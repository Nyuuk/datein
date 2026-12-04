// @ts-nocheck — integration tests use runtime-typed env mocks
import { describe, it, expect, vi, afterEach } from "vitest";
import { signJwt, verifyJwt } from "../src/worker/lib/jwt";
import { isRegistrationAllowed } from "../src/worker/lib/config";
import { encodeSingleFreeTextAnswer } from "../src/shared/theme-contract";
import app from "../src/worker/index";
import { MockDB, createMockD1 } from "./mock-d1";

// ─── Constants ────────────────────────────────────────────────────────────────

const SECRET = "test-jwt-secret-32-chars-padding!";
const APP_URL = "http://localhost";
const mockCtx = { waitUntil: () => {}, passThroughOnException: () => {} };
const mockAssets = { fetch: async () => new Response("spa", { status: 200 }) };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeEnv(db: MockDB, overrides: Record<string, unknown> = {}) {
  return {
    DB: createMockD1(db),
    ASSETS: mockAssets,
    JWT_SECRET: SECRET,
    APP_URL,
    REGISTERED_ALLOW: "false",
    GOOGLE_CLIENT_ID: "g-client-id",
    GOOGLE_CLIENT_SECRET: "g-client-secret",
    ...overrides,
  };
}

async function authCookie(userId: string, email: string): Promise<string> {
  const token = await signJwt({ sub: userId, email }, SECRET);
  return `datein_session=${encodeURIComponent(token)}`;
}

function appFetch(method: string, path: string, env: ReturnType<typeof makeEnv>, opts: {
  cookie?: string;
  origin?: string;
  body?: unknown;
} = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers["Cookie"] = opts.cookie;
  if (opts.origin) headers["Origin"] = opts.origin;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const request = new Request(`${APP_URL}${path}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return app.fetch(request, env, mockCtx);
}

// Minimal valid invite config and bodies
const validConfig = {
  openerTitle: "Mau jalan kemana?",
  openerMessage: "Yuk pilih tempat kita",
  steps: [{
    id: "pick",
    type: "single",
    label: "Pilih tempat",
    options: [{ id: "mall", label: "Mall" }, { id: "cafe", label: "Cafe" }],
  }],
};

const createBody = {
  slug: "user-a-invite",
  title: "Invite Milik A",
  theme: "playful-pastel",
  config: validConfig,
};

const updateBody = {
  title: "Updated Invite",
  theme: "playful-pastel",
  config: validConfig,
  isActive: true,
};

// Pre-seeded user rows
const userA = {
  id: "user-a-id",
  google_sub: "gsub-a",
  email: "usera@example.com",
  name: "User A",
  avatar_url: null,
  created_at: "2026-01-01T00:00:00.000Z",
};
const userB = {
  id: "user-b-id",
  google_sub: "gsub-b",
  email: "userb@example.com",
  name: "User B",
  avatar_url: null,
  created_at: "2026-01-01T00:00:00.000Z",
};
const inviteForA = {
  id: "invite-a-id",
  slug: "user-a-invite",
  owner_id: "user-a-id",
  theme: "playful-pastel",
  title: "Invite Milik A",
  config_json: JSON.stringify(validConfig),
  is_active: 1,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function dbWithUsersAndInvite(): MockDB {
  const db = new MockDB();
  db.addUser(userA);
  db.addUser(userB);
  db.addInvite(inviteForA);
  return db;
}

// ─── 1. JWT unit tests ────────────────────────────────────────────────────────

describe("signJwt / verifyJwt", () => {
  it("valid token returns payload with sub and email", async () => {
    const token = await signJwt({ sub: "user-1", email: "a@b.com" }, SECRET);
    const payload = await verifyJwt(token, SECRET);
    expect(payload).not.toBeNull();
    expect(payload!.sub).toBe("user-1");
    expect(payload!.email).toBe("a@b.com");
  });

  it("expired token returns null", async () => {
    const token = await signJwt({ sub: "user-1", email: "a@b.com" }, SECRET, -100);
    const payload = await verifyJwt(token, SECRET);
    expect(payload).toBeNull();
  });

  it("tampered payload returns null", async () => {
    const token = await signJwt({ sub: "user-1", email: "a@b.com" }, SECRET);
    const parts = token.split(".");
    // Replace payload with a different base64url-encoded object
    const malicious = btoa(JSON.stringify({ sub: "admin", email: "evil@evil.com", iat: 0, exp: 9999999999 }))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
    const tampered = `${parts[0]}.${malicious}.${parts[2]}`;
    const payload = await verifyJwt(tampered, SECRET);
    expect(payload).toBeNull();
  });

  it("wrong secret returns null", async () => {
    const token = await signJwt({ sub: "user-1", email: "a@b.com" }, SECRET);
    const payload = await verifyJwt(token, "wrong-secret");
    expect(payload).toBeNull();
  });

  it("malformed token (not 3 parts) returns null", async () => {
    expect(await verifyJwt("not.a.valid.jwt.at.all", SECRET)).toBeNull();
    expect(await verifyJwt("only-two.parts", SECRET)).toBeNull();
  });

  it("malformed base64url in signature returns null (not throw)", async () => {
    const token = await signJwt({ sub: "u1", email: "a@b.com" }, SECRET);
    const parts = token.split(".");
    // Replace signature with invalid base64url (non-base64 chars)
    const tampered = `${parts[0]}.${parts[1]}.!!!invalid@@@`;
    await expect(verifyJwt(tampered, SECRET)).resolves.toBeNull();
  });

  it("malformed base64url signature → 401 (not 500) via auth middleware", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/invites", env, {
      cookie: "datein_session=header.payload.!!!bad-sig@@@",
    });
    expect(res.status).toBe(401);
  });
});

// ─── 1b. parseCookies malformed percent-encoding ────────────────────────────

import { parseCookies } from "../src/worker/lib/cookies";

describe("parseCookies — malformed percent-encoding", () => {
  it("does not throw on malformed %E0%A4%A (truncated sequence)", () => {
    expect(() => parseCookies("bad=%E0%A4%A")).not.toThrow();
  });

  it("falls back to raw value for malformed encoding", () => {
    const result = parseCookies("bad=%E0%A4%A");
    expect(result["bad"]).toBe("%E0%A4%A");
  });

  it("parses valid cookies alongside malformed ones", () => {
    const result = parseCookies("ok=hello; bad=%E0%A4%A; also=world");
    expect(result["ok"]).toBe("hello");
    expect(result["also"]).toBe("world");
    expect(result["bad"]).toBe("%E0%A4%A");
  });

  it("malformed cookie header → 401 not 500 via auth endpoint", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/invites", env, {
      cookie: "datein_session=%E0%A4%A",
    });
    expect(res.status).toBe(401);
  });
});

// ─── 2. isRegistrationAllowed ─────────────────────────────────────────────────

describe("isRegistrationAllowed", () => {
  const makePartialEnv = (val?: string) => ({ REGISTERED_ALLOW: val } as any);

  it("returns false when REGISTERED_ALLOW is undefined (default)", () => {
    expect(isRegistrationAllowed(makePartialEnv(undefined))).toBe(false);
  });
  it("returns false for 'false'", () => {
    expect(isRegistrationAllowed(makePartialEnv("false"))).toBe(false);
  });
  it("returns false for '1'", () => {
    expect(isRegistrationAllowed(makePartialEnv("1"))).toBe(false);
  });
  it("returns false for empty string", () => {
    expect(isRegistrationAllowed(makePartialEnv(""))).toBe(false);
  });
  it("returns true for 'true'", () => {
    expect(isRegistrationAllowed(makePartialEnv("true"))).toBe(true);
  });
  it("returns true for ' TRUE ' (case-insensitive, trimmed)", () => {
    expect(isRegistrationAllowed(makePartialEnv(" TRUE "))).toBe(true);
  });
});

// ─── 3. GET /api/config ───────────────────────────────────────────────────────

describe("GET /api/config", () => {
  it("returns { registeredAllow: false } and does not leak secrets", async () => {
    const db = new MockDB();
    const env = makeEnv(db, { REGISTERED_ALLOW: "false" });
    const res = await appFetch("GET", "/api/config", env);
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body).toHaveProperty("registeredAllow", false);
    // must not expose JWT secret or any other sensitive key
    const raw = JSON.stringify(body);
    expect(raw).not.toContain(SECRET);
    expect(raw).not.toContain("g-client-secret");
  });

  it("returns { registeredAllow: true } when REGISTERED_ALLOW='true'", async () => {
    const db = new MockDB();
    const env = makeEnv(db, { REGISTERED_ALLOW: "true" });
    const res = await appFetch("GET", "/api/config", env);
    const body = await res.json() as any;
    expect(body.registeredAllow).toBe(true);
  });
});

// ─── 4. Auth required (401) ───────────────────────────────────────────────────

describe("authenticated endpoints → 401 without valid session", () => {
  const db = new MockDB();
  const env = makeEnv(db);

  it("GET /api/invites without cookie → 401", async () => {
    const res = await appFetch("GET", "/api/invites", env);
    expect(res.status).toBe(401);
  });

  it("GET /api/invites with invalid cookie → 401", async () => {
    const res = await appFetch("GET", "/api/invites", env, {
      cookie: "datein_session=totally-invalid-token",
    });
    expect(res.status).toBe(401);
  });

  it("GET /api/auth/me without cookie → 401", async () => {
    const res = await appFetch("GET", "/api/auth/me", env);
    expect(res.status).toBe(401);
  });
});

// ─── 5. IDOR isolation ────────────────────────────────────────────────────────

describe("IDOR isolation — User B cannot access User A's invite", () => {
  let cookieB: string;
  let env: ReturnType<typeof makeEnv>;

  beforeEachAsync(async () => {
    env = makeEnv(dbWithUsersAndInvite());
    cookieB = await authCookie(userB.id, userB.email);
  });

  it("GET /api/invites/user-a-invite as User B → 404", async () => {
    const res = await appFetch("GET", "/api/invites/user-a-invite", env, { cookie: cookieB });
    expect(res.status).toBe(404);
  });

  it("PUT /api/invites/user-a-invite as User B → 404", async () => {
    const res = await appFetch("PUT", "/api/invites/user-a-invite", env, {
      cookie: cookieB,
      body: updateBody,
    });
    expect(res.status).toBe(404);
  });

  it("DELETE /api/invites/user-a-invite as User B → 404", async () => {
    const res = await appFetch("DELETE", "/api/invites/user-a-invite", env, { cookie: cookieB });
    expect(res.status).toBe(404);
  });

  it("GET /api/invites/user-a-invite/responses as User B → 404", async () => {
    const res = await appFetch("GET", "/api/invites/user-a-invite/responses", env, { cookie: cookieB });
    expect(res.status).toBe(404);
  });
});

// ─── 6. CSRF origin check ─────────────────────────────────────────────────────

describe("CSRF origin check → 403 for wrong Origin", () => {
  const EVIL = "https://evil.example";

  it("POST /api/auth/logout with evil Origin → 403", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("POST", "/api/auth/logout", env, { origin: EVIL });
    expect(res.status).toBe(403);
  });

  it("POST /api/invites with evil Origin (authenticated) → 403", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);
    const res = await appFetch("POST", "/api/invites", env, {
      cookie,
      origin: EVIL,
      body: createBody,
    });
    expect(res.status).toBe(403);
  });
});

// ─── 7. Public invite endpoint ────────────────────────────────────────────────

describe("GET /api/public/invites/:slug", () => {
  it("active invite → 200 with safe fields only (no id, owner_id, email)", async () => {
    const db = new MockDB();
    db.addInvite(inviteForA);
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/public/invites/user-a-invite", env);
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    const invite = body.invite;
    expect(invite).toHaveProperty("slug", "user-a-invite");
    expect(invite).toHaveProperty("theme");
    expect(invite).toHaveProperty("title");
    expect(invite).toHaveProperty("config");
    // must NOT expose internal fields
    expect(invite).not.toHaveProperty("id");
    expect(invite).not.toHaveProperty("owner_id");
    expect(invite).not.toHaveProperty("ownerId");
    expect(JSON.stringify(invite)).not.toContain("@example.com");
    expect(JSON.stringify(invite)).not.toContain("google_sub");
  });

  it("inactive invite → 404", async () => {
    const db = new MockDB();
    db.addInvite({ ...inviteForA, slug: "inactive-invite", id: "inv-inactive", is_active: 0 });
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/public/invites/inactive-invite", env);
    expect(res.status).toBe(404);
  });

  it("nonexistent slug → 404", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/public/invites/does-not-exist", env);
    expect(res.status).toBe(404);
  });
});

// ─── 8. Public respond flow ───────────────────────────────────────────────────

describe("POST /api/public/invites/:slug/respond", () => {
  it("valid payload → 201; response visible to invite owner", async () => {
    const db = new MockDB();
    db.addUser(userA);
    db.addInvite(inviteForA);
    const env = makeEnv(db);

    const res = await appFetch("POST", "/api/public/invites/user-a-invite/respond", env, {
      body: { answers: { pick: "mall" }, respondentName: "Nadia" },
    });
    expect(res.status).toBe(201);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
    expect(body.id).toBeTruthy();

    // Owner A can see the response
    const cookieA = await authCookie(userA.id, userA.email);
    const listRes = await appFetch("GET", "/api/invites/user-a-invite/responses", env, { cookie: cookieA });
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json() as any;
    expect(listBody.responses).toHaveLength(1);
    expect(listBody.responses[0].respondentName).toBe("Nadia");
  });

  it("invalid payload (invalid option) → 400", async () => {
    const db = new MockDB();
    db.addInvite(inviteForA);
    const env = makeEnv(db);
    const res = await appFetch("POST", "/api/public/invites/user-a-invite/respond", env, {
      body: { answers: { pick: "INVALID_OPTION" } },
    });
    expect(res.status).toBe(400);
  });

  it("inactive invite → 404", async () => {
    const db = new MockDB();
    db.addInvite({ ...inviteForA, slug: "inactive-slug", id: "inv-off", is_active: 0 });
    const env = makeEnv(db);
    const res = await appFetch("POST", "/api/public/invites/inactive-slug/respond", env, {
      body: { answers: { pick: "mall" } },
    });
    expect(res.status).toBe(404);
  });

  it("non-JSON body → 400", async () => {
    const db = new MockDB();
    db.addInvite(inviteForA);
    const env = makeEnv(db);
    const req = new Request(`${APP_URL}/api/public/invites/user-a-invite/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json{{{",
    });
    const res = await app.fetch(req, env, mockCtx);
    expect(res.status).toBe(400);
  });

  describe("single step with allowFreeText: true", () => {
    const freeTextConfig = {
      openerTitle: "Mau makan dimana?",
      openerMessage: "Pilih tempat makan favoritmu",
      steps: [{
        id: "pick",
        type: "single",
        label: "Pilih tempat",
        required: true,
        options: [
          { id: "mall", label: "Mall" },
          {
            id: "other",
            label: "Lainnya",
            emoji: "✍️",
            allowFreeText: true,
            freeTextPlaceholder: "Tulis tempat...",
          },
        ],
      }],
    };

    const freeTextInvite = {
      ...inviteForA,
      id: "invite-freetext-id",
      slug: "free-text-invite",
      config_json: JSON.stringify(freeTextConfig),
    };

    it("valid free-text answer → 201 and GET /api/invites/:slug/responses → 200 with answers", async () => {
      const db = new MockDB();
      db.addUser(userA);
      db.addInvite(freeTextInvite);
      const env = makeEnv(db);

      const encodedAnswer = encodeSingleFreeTextAnswer("other", "Kedai Ramen");
      const res = await appFetch("POST", "/api/public/invites/free-text-invite/respond", env, {
        body: { answers: { pick: encodedAnswer }, respondentName: "Nadia" },
      });
      expect(res.status).toBe(201);
      const body = await res.json() as any;
      expect(body.ok).toBe(true);
      expect(body.id).toBeTruthy();

      const cookieA = await authCookie(userA.id, userA.email);
      const listRes = await appFetch("GET", "/api/invites/free-text-invite/responses", env, { cookie: cookieA });
      expect(listRes.status).toBe(200);
      const listBody = await listRes.json() as any;
      expect(listBody.responses).toHaveLength(1);
      expect(listBody.responses[0].respondentName).toBe("Nadia");
      expect(listBody.responses[0].answers).toEqual({ pick: encodedAnswer });
    });

    it("free-text option with empty or whitespace text → 400", async () => {
      const db = new MockDB();
      db.addInvite(freeTextInvite);
      const env = makeEnv(db);

      const emptyRes = await appFetch("POST", "/api/public/invites/free-text-invite/respond", env, {
        body: { answers: { pick: encodeSingleFreeTextAnswer("other", "") } },
      });
      expect(emptyRes.status).toBe(400);

      const spaceRes = await appFetch("POST", "/api/public/invites/free-text-invite/respond", env, {
        body: { answers: { pick: encodeSingleFreeTextAnswer("other", "   ") } },
      });
      expect(spaceRes.status).toBe(400);

      const plainRes = await appFetch("POST", "/api/public/invites/free-text-invite/respond", env, {
        body: { answers: { pick: "other" } },
      });
      expect(plainRes.status).toBe(400);
    });
  });
});

// ─── 9. OAuth callback & REGISTERED_ALLOW gate ───────────────────────────────

describe("GET /api/auth/google/callback — REGISTERED_ALLOW gate", () => {
  const GOOGLE_SUB = "gsub-google-123";
  const GOOGLE_EMAIL = "oauth@example.com";
  const GOOGLE_NAME = "OAuth User";
  const OAUTH_STATE = "test-oauth-state-xyz";

  function mockGoogleFetch() {
    return vi.fn(async (url: string) => {
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ access_token: "mock-access-token" }), {
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.startsWith("https://openidconnect.googleapis.com/v1/userinfo")) {
        return new Response(JSON.stringify({
          sub: GOOGLE_SUB,
          email: GOOGLE_EMAIL,
          name: GOOGLE_NAME,
        }), { headers: { "Content-Type": "application/json" } });
      }
      return new Response("not found", { status: 404 });
    });
  }

  function callbackRequest(): Request {
    const url = `${APP_URL}/api/auth/google/callback?code=test-code&state=${OAUTH_STATE}`;
    return new Request(url, {
      headers: { Cookie: `datein_oauth_state=${OAUTH_STATE}` },
    });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("new user + REGISTERED_ALLOW=false → 302 to /?authError=registration_closed, no session cookie, user not in DB", async () => {
    vi.stubGlobal("fetch", mockGoogleFetch());
    const db = new MockDB(); // empty — no existing user
    const env = makeEnv(db, { REGISTERED_ALLOW: "false" });
    const res = await app.fetch(callbackRequest(), env, mockCtx);

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toContain("authError=registration_closed");
    // no session cookie set
    const cookies = res.headers.getSetCookie?.() ?? [];
    const hasSession = cookies.some(c => c.startsWith("datein_session=") && !c.includes("Max-Age=0"));
    expect(hasSession).toBe(false);
    // user not created in DB
    expect(db.users.size).toBe(0);
  });

  it("existing user + REGISTERED_ALLOW=false → 302 to /dashboard, session cookie set", async () => {
    vi.stubGlobal("fetch", mockGoogleFetch());
    const db = new MockDB();
    db.addUser({
      id: "existing-user-id",
      google_sub: GOOGLE_SUB,
      email: GOOGLE_EMAIL,
      name: GOOGLE_NAME,
      avatar_url: null,
      created_at: "2026-01-01T00:00:00.000Z",
    });
    const env = makeEnv(db, { REGISTERED_ALLOW: "false" });
    const res = await app.fetch(callbackRequest(), env, mockCtx);

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toContain("/dashboard");
    const cookies = res.headers.getSetCookie?.() ?? [];
    const hasSession = cookies.some(c => c.startsWith("datein_session=") && !c.includes("Max-Age=0"));
    expect(hasSession).toBe(true);
  });

  it("new user + REGISTERED_ALLOW=true → user created in DB, 302 to /dashboard, session cookie set", async () => {
    vi.stubGlobal("fetch", mockGoogleFetch());
    const db = new MockDB(); // empty
    const env = makeEnv(db, { REGISTERED_ALLOW: "true" });
    const res = await app.fetch(callbackRequest(), env, mockCtx);

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toContain("/dashboard");
    // user created
    const createdUser = [...db.users.values()].find(u => u.google_sub === GOOGLE_SUB);
    expect(createdUser).toBeTruthy();
    expect(createdUser!.email).toBe(GOOGLE_EMAIL);
    // session cookie set
    const cookies = res.headers.getSetCookie?.() ?? [];
    const hasSession = cookies.some(c => c.startsWith("datein_session=") && !c.includes("Max-Age=0"));
    expect(hasSession).toBe(true);
  });
});

// ─── Helper used above ────────────────────────────────────────────────────────

// Vitest doesn't expose beforeEachAsync by name — it's just beforeEach with async callback
// (the describe blocks above use a local `beforeEachAsync` that must be replaced)
// — rewire: replace usage above to use beforeEach from vitest scope

import { beforeEach } from "vitest";
function beforeEachAsync(fn: () => Promise<void>) {
  beforeEach(fn);
}
