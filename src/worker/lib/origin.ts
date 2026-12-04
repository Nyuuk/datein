import type { Context } from "hono";
import type { AppBindings } from "../env";
import { getAppUrl } from "./config";

export function checkOrigin(c: Context<AppBindings>): boolean {
  const origin = c.req.header("Origin");
  if (!origin) return true; // non-browser requests allowed (e.g. server-to-server); SameSite=Lax handles browser CSRF

  const appUrl = getAppUrl(c.env, c.req.url);
  const appOrigin = new URL(appUrl).origin;
  const reqOrigin = new URL(c.req.url).origin;

  return origin === appOrigin || origin === reqOrigin;
}
