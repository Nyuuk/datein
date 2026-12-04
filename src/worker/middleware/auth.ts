import { createMiddleware } from "hono/factory";
import type { AppBindings } from "../env";
import { parseCookies } from "../lib/cookies";
import { verifyJwt } from "../lib/jwt";
import { findUserById } from "../repositories/users";

export const requireAuth = createMiddleware<AppBindings>(async (c, next) => {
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

  await next();
});
