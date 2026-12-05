import { createMiddleware } from "hono/factory";
import type { AppBindings } from "../env";
import { parseCookies } from "../lib/cookies";
import { verifyJwt } from "../lib/jwt";
import { findUserById } from "../repositories/users";
import { findApiKeyWithUserByHash, touchApiKeyLastUsed, sha256Hex } from "../repositories/apiKeys";

export const requireAuth = createMiddleware<AppBindings>(async (c, next) => {
  const authHeader = c.req.header("Authorization") ?? "";
  const xApiKeyHeader = c.req.header("X-API-Key");

  // Match "Bearer" (case-insensitive) followed by optional token; handles Fetch API
  // normalization where trailing whitespace is stripped ("Bearer   " → "Bearer")
  const bearerMatch = authHeader.match(/^bearer\s*(.*)/i);
  const hasApiKeyAttempt = bearerMatch !== null || xApiKeyHeader !== undefined;
  let rawToken: string | null = null;
  if (bearerMatch !== null) {
    rawToken = (bearerMatch[1] ?? "").trim() || null;
  } else if (xApiKeyHeader !== undefined) {
    rawToken = xApiKeyHeader.trim() || null;
  }

  if (hasApiKeyAttempt) {
    if (!rawToken) {
      return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid or revoked API key" } }, 401);
    }
    const keyHash = await sha256Hex(rawToken);
    const result = await findApiKeyWithUserByHash(c.env.DB, keyHash);
    if (!result) {
      return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid or revoked API key" } }, 401);
    }

    c.set("user", {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      avatarUrl: result.user.avatarUrl,
      createdAt: result.user.createdAt,
    });
    c.set("authType", "api_key");

    const updatePromise = touchApiKeyLastUsed(c.env.DB, result.key.id).catch(() => {});
    try {
      c.executionCtx.waitUntil(updatePromise);
    } catch {
      // executionCtx unavailable in some test environments
    }

    return next();
  }

  // Session cookie auth
  const cookieHeader = c.req.header("Cookie");
  const cookies = parseCookies(cookieHeader);
  const token = cookies["datein_session"];

  if (!token) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "Authentication required" } }, 401);
  }

  const secret = c.env.JWT_SECRET;
  if (!secret) {
    return c.json({ error: { code: "SERVER_ERROR", message: "Server misconfiguration" } }, 500);
  }

  const payload = await verifyJwt(token, secret);
  if (!payload) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid or expired session" } }, 401);
  }

  const user = await findUserById(c.env.DB, payload.sub);
  if (!user) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "User not found" } }, 401);
  }

  c.set("user", {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  });
  c.set("authType", "session");

  await next();
});

// Guards that API key management endpoints are session-only (prevents API key self-replication)
export const requireSessionAuth = createMiddleware<AppBindings>(async (c, next) => {
  let calledNext = false;
  const innerNext = async () => { calledNext = true; };
  const result = await requireAuth(c, innerNext);
  if (!calledNext) return result;

  if (c.get("authType") === "api_key") {
    return c.json(
      { error: { code: "FORBIDDEN", message: "API key management requires browser session authentication" } },
      403,
    );
  }
  await next();
});
