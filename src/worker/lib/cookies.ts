export function parseCookies(cookieHeader: string | null | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader.split(";").map((pair) => {
      const idx = pair.indexOf("=");
      if (idx === -1) return [pair.trim(), ""];
      const rawVal = pair.slice(idx + 1).trim();
      let decoded: string;
      try {
        decoded = decodeURIComponent(rawVal);
      } catch {
        decoded = rawVal;
      }
      return [pair.slice(0, idx).trim(), decoded];
    }),
  );
}

function secureFlag(isHttps: boolean): string {
  return isHttps ? "; Secure" : "";
}

export function makeSessionCookie(token: string, isHttps: boolean): string {
  return `datein_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secureFlag(isHttps)}`;
}

export function makeStateCookie(state: string, isHttps: boolean): string {
  return `datein_oauth_state=${encodeURIComponent(state)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${secureFlag(isHttps)}`;
}

export function clearSessionCookie(isHttps: boolean): string {
  return `datein_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag(isHttps)}`;
}

export function clearStateCookie(isHttps: boolean): string {
  return `datein_oauth_state=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag(isHttps)}`;
}
