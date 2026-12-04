import { Hono } from "hono";
import type { AppBindings } from "../env";
import { getAppUrl, isHttpsUrl, isRegistrationAllowed } from "../lib/config";
import {
  clearSessionCookie,
  clearStateCookie,
  makeSessionCookie,
  makeStateCookie,
  parseCookies,
} from "../lib/cookies";
import { newId, newOAuthState } from "../lib/id";
import { signJwt } from "../lib/jwt";
import { checkOrigin } from "../lib/origin";
import { createUser, findUserByEmail, findUserByGoogleSub, linkGoogleSub, updateUserProfile } from "../repositories/users";
import { requireAuth } from "../middleware/auth";

const authRoutes = new Hono<AppBindings>();

authRoutes.get("/google", (c) => {
  const { GOOGLE_CLIENT_ID, JWT_SECRET } = c.env;
  const appUrl = getAppUrl(c.env, c.req.url);

  if (!GOOGLE_CLIENT_ID || !JWT_SECRET) {
    return c.redirect(`${appUrl}/?authError=oauth_not_configured`);
  }

  const state = newOAuthState();
  const isHttps = isHttpsUrl(c.req.url);

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${appUrl}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  const headers = new Headers();
  headers.append("Set-Cookie", makeStateCookie(state, isHttps));
  headers.append("Location", `https://accounts.google.com/o/oauth2/v2/auth?${params}`);

  return new Response(null, { status: 302, headers });
});

authRoutes.get("/google/callback", async (c) => {
  const appUrl = getAppUrl(c.env, c.req.url);
  const isHttps = isHttpsUrl(c.req.url);
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, JWT_SECRET } = c.env;

  const clearState = clearStateCookie(isHttps);

  const { code, state: stateParam, error: oauthError } = c.req.query() as Record<string, string>;

  if (oauthError) {
    const headers = new Headers({ Location: `${appUrl}/?authError=oauth_denied` });
    headers.append("Set-Cookie", clearState);
    return new Response(null, { status: 302, headers });
  }

  const cookies = parseCookies(c.req.header("Cookie"));
  const storedState = cookies["datein_oauth_state"];

  if (!stateParam || !storedState || stateParam !== storedState) {
    const headers = new Headers({ Location: `${appUrl}/?authError=invalid_state` });
    headers.append("Set-Cookie", clearState);
    return new Response(null, { status: 302, headers });
  }

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !JWT_SECRET) {
    const headers = new Headers({ Location: `${appUrl}/?authError=oauth_not_configured` });
    headers.append("Set-Cookie", clearState);
    return new Response(null, { status: 302, headers });
  }

  // Exchange code for tokens
  let accessToken: string;
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenRes.json<{ access_token?: string; error?: string }>();
    if (!tokenData.access_token) throw new Error("No access_token");
    accessToken = tokenData.access_token;
  } catch {
    const headers = new Headers({ Location: `${appUrl}/?authError=token_exchange_failed` });
    headers.append("Set-Cookie", clearState);
    return new Response(null, { status: 302, headers });
  }

  // Get user info
  let googleUser: { sub: string; email: string; name: string; picture?: string };
  try {
    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await userRes.json<{
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    }>();
    if (!data.sub || !data.email) throw new Error("Missing sub or email");
    googleUser = { sub: data.sub, email: data.email, name: data.name ?? data.email, picture: data.picture };
  } catch {
    const headers = new Headers({ Location: `${appUrl}/?authError=userinfo_failed` });
    headers.append("Set-Cookie", clearState);
    return new Response(null, { status: 302, headers });
  }

  // Find or register user
  let user = await findUserByGoogleSub(c.env.DB, googleUser.sub);

  if (!user) {
    const existingByEmail = await findUserByEmail(c.env.DB, googleUser.email);
    if (existingByEmail) {
      await linkGoogleSub(c.env.DB, existingByEmail.id, googleUser.sub, googleUser.name, googleUser.picture ?? null);
      user = { ...existingByEmail, googleSub: googleUser.sub, name: googleUser.name, avatarUrl: googleUser.picture ?? null };
    } else {
      if (!isRegistrationAllowed(c.env)) {
        const headers = new Headers({ Location: `${appUrl}/?authError=registration_closed` });
        headers.append("Set-Cookie", clearState);
        return new Response(null, { status: 302, headers });
      }
      user = await createUser(c.env.DB, {
        id: newId(),
        googleSub: googleUser.sub,
        email: googleUser.email,
        name: googleUser.name,
        avatarUrl: googleUser.picture ?? null,
      });
    }
  } else {
    if (user.name !== googleUser.name || user.avatarUrl !== (googleUser.picture ?? null)) {
      await updateUserProfile(c.env.DB, user.id, {
        name: googleUser.name,
        avatarUrl: googleUser.picture ?? null,
      });
    }
  }

  const token = await signJwt({ sub: user.id, email: user.email }, JWT_SECRET);

  const headers = new Headers({ Location: `${appUrl}/dashboard` });
  headers.append("Set-Cookie", clearState);
  headers.append("Set-Cookie", makeSessionCookie(token, isHttps));

  return new Response(null, { status: 302, headers });
});

authRoutes.post("/logout", (c) => {
  if (!checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }
  const isHttps = isHttpsUrl(c.req.url);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(isHttps),
    },
  });
});

authRoutes.get("/me", requireAuth, (c) => {
  const user = c.get("user");
  return c.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    },
  });
});

export default authRoutes;
