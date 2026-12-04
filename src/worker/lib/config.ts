import type { Env } from "../env";

export function isRegistrationAllowed(env: Env): boolean {
  return (env.REGISTERED_ALLOW ?? "").trim().toLowerCase() === "true";
}

export function getAppUrl(env: Env, reqUrl: string): string {
  if (env.APP_URL) {
    return env.APP_URL.trimEnd().replace(/\/$/, "");
  }
  const url = new URL(reqUrl);
  return `${url.protocol}//${url.host}`;
}

export function isHttpsUrl(url: string): boolean {
  return url.startsWith("https://");
}
