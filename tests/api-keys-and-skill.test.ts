// @ts-nocheck — integration tests use runtime-typed env mocks
import { describe, it, expect, beforeEach } from "vitest";
import { signJwt } from "../src/worker/lib/jwt";
import { generateApiKey } from "../src/worker/repositories/apiKeys";
import { THEME_IDS } from "../src/shared/theme-contract";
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

function appFetch(
  method: string,
  path: string,
  env: ReturnType<typeof makeEnv>,
  opts: { cookie?: string; origin?: string; body?: unknown; authHeader?: string; xApiKey?: string } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers["Cookie"] = opts.cookie;
  if (opts.origin) headers["Origin"] = opts.origin;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.authHeader) headers["Authorization"] = opts.authHeader;
  if (opts.xApiKey) headers["X-API-Key"] = opts.xApiKey;
  const request = new Request(`${APP_URL}${path}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return app.fetch(request, env, mockCtx);
}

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

const inviteForA = {
  id: "invite-a-id",
  slug: "invite-of-a",
  owner_id: "user-a-id",
  theme: "playful-pastel",
  title: "Invite Milik A",
  config_json: JSON.stringify(validConfig),
  is_active: 1,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

// Pre-compute a real API key hash for testing
async function makeTestApiKey(db: MockDB, userId: string, name = "Test Key") {
  const { rawKey, keyPrefix, keyHash } = await generateApiKey();
  const keyId = `apikey-${userId}-1`;
  db.addApiKey({
    id: keyId,
    user_id: userId,
    name,
    key_prefix: keyPrefix,
    key_hash: keyHash,
    last_used_at: null,
    created_at: "2026-01-01T00:00:00.000Z",
  });
  return { rawKey, keyPrefix, keyHash, keyId };
}

// ─── 1. GET /skill.md ─────────────────────────────────────────────────────────

describe("GET /skill.md", () => {
  it("returns 200 with text/markdown content type", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/markdown");
  });

  it("contains Cache-Control: public, max-age=300", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
  });

  it("contains APP_URL", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).toContain(APP_URL);
  });

  it("contains all THEME_IDS", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    for (const themeId of THEME_IDS) {
      expect(body).toContain(themeId);
    }
  });

  it("contains allowed HTML tags documentation", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).toContain("<b>");
    expect(body).toContain("<strong>");
    expect(body).toContain("<a href=");
    expect(body).toContain("<code>");
  });

  it("contains curl examples", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).toContain("curl");
    expect(body).toContain("/api/auth/me");
    expect(body).toContain("/api/invites");
    expect(body).toContain("Authorization: Bearer");
  });

  it("does NOT contain any real credentials or secrets", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("g-client-secret");
  });

  it("YAML frontmatter has name: datein", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).toContain("name: datein");
  });

  it("contains /d/<slug> public invite URL format", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/skill.md", env);
    const body = await res.text();
    expect(body).toContain("/d/<slug>");
  });
});

// ─── 2. API Keys CRUD via session auth ────────────────────────────────────────

describe("API Keys CRUD — session auth", () => {
  let db: MockDB;
  let env: ReturnType<typeof makeEnv>;
  let cookieA: string;

  beforeEach(async () => {
    db = new MockDB();
    db.addUser(userA);
    env = makeEnv(db);
    cookieA = await authCookie(userA.id, userA.email);
  });

  it("GET /api/keys → 200 with empty list initially", async () => {
    const res = await appFetch("GET", "/api/keys", env, { cookie: cookieA, origin: APP_URL });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.keys).toEqual([]);
  });

  it("POST /api/keys → 201 with rawKey and apiKey metadata; keyHash never exposed", async () => {
    const res = await appFetch("POST", "/api/keys", env, {
      cookie: cookieA,
      origin: APP_URL,
      body: { name: "Claude Agent" },
    });
    expect(res.status).toBe(201);
    const body = await res.json() as any;
    expect(body.key).toBeTruthy();
    expect(body.key).toMatch(/^di_[0-9a-f]{48}$/);
    expect(body.apiKey).toHaveProperty("id");
    expect(body.apiKey).toHaveProperty("name", "Claude Agent");
    expect(body.apiKey).toHaveProperty("keyPrefix");
    expect(body.apiKey).toHaveProperty("createdAt");
    // keyHash must NEVER be in response
    expect(JSON.stringify(body)).not.toContain("keyHash");
    expect(JSON.stringify(body)).not.toContain("key_hash");
  });

  it("POST /api/keys → key appears in GET /api/keys list (without keyHash)", async () => {
    await appFetch("POST", "/api/keys", env, {
      cookie: cookieA, origin: APP_URL,
      body: { name: "My Key" },
    });
    const res = await appFetch("GET", "/api/keys", env, { cookie: cookieA, origin: APP_URL });
    const body = await res.json() as any;
    expect(body.keys).toHaveLength(1);
    expect(body.keys[0].name).toBe("My Key");
    expect(body.keys[0]).not.toHaveProperty("keyHash");
    expect(body.keys[0]).not.toHaveProperty("key_hash");
  });

  it("DELETE /api/keys/:id → 200 { ok: true }; key disappears from list", async () => {
    const createRes = await appFetch("POST", "/api/keys", env, {
      cookie: cookieA, origin: APP_URL,
      body: { name: "To Delete" },
    });
    const { apiKey } = await createRes.json() as any;
    const delRes = await appFetch("DELETE", `/api/keys/${apiKey.id}`, env, { cookie: cookieA, origin: APP_URL });
    expect(delRes.status).toBe(200);
    const delBody = await delRes.json() as any;
    expect(delBody.ok).toBe(true);

    const listRes = await appFetch("GET", "/api/keys", env, { cookie: cookieA, origin: APP_URL });
    const listBody = await listRes.json() as any;
    expect(listBody.keys).toHaveLength(0);
  });

  it("DELETE /api/keys/:id for non-existent key → 404", async () => {
    const res = await appFetch("DELETE", "/api/keys/no-such-id", env, { cookie: cookieA, origin: APP_URL });
    expect(res.status).toBe(404);
  });

  it("POST /api/keys with empty name → 400", async () => {
    const res = await appFetch("POST", "/api/keys", env, {
      cookie: cookieA, origin: APP_URL,
      body: { name: "   " },
    });
    expect(res.status).toBe(400);
  });

  it("POST /api/keys with name > 60 chars → 400", async () => {
    const res = await appFetch("POST", "/api/keys", env, {
      cookie: cookieA, origin: APP_URL,
      body: { name: "A".repeat(61) },
    });
    expect(res.status).toBe(400);
  });
});

// ─── 3. Session-only protection on /api/keys ─────────────────────────────────

describe("API Keys endpoints — session-only protection", () => {
  it("GET /api/keys without auth → 401", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/keys", env);
    expect(res.status).toBe(401);
  });

  it("POST /api/keys without auth → 401", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("POST", "/api/keys", env, { body: { name: "x" } });
    expect(res.status).toBe(401);
  });

  it("GET /api/keys authenticated with API key → 403 FORBIDDEN", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey } = await makeTestApiKey(db, userA.id);
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/keys", env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(403);
  });

  it("POST /api/keys authenticated with API key → 403 FORBIDDEN", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey } = await makeTestApiKey(db, userA.id);
    const env = makeEnv(db);
    const res = await appFetch("POST", "/api/keys", env, {
      authHeader: `Bearer ${rawKey}`,
      body: { name: "Self-replicate" },
    });
    expect(res.status).toBe(403);
  });

  it("DELETE /api/keys/:id authenticated with API key → 403 FORBIDDEN", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey, keyId } = await makeTestApiKey(db, userA.id);
    const env = makeEnv(db);
    const res = await appFetch("DELETE", `/api/keys/${keyId}`, env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(403);
  });
});

// ─── 4. CSRF origin check on /api/keys ───────────────────────────────────────

describe("CSRF origin check on /api/keys", () => {
  const EVIL = "https://evil.example";

  it("POST /api/keys with evil Origin → 403", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);
    const res = await appFetch("POST", "/api/keys", env, {
      cookie, origin: EVIL, body: { name: "evil key" },
    });
    expect(res.status).toBe(403);
  });

  it("DELETE /api/keys/:id with evil Origin → 403", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);
    const res = await appFetch("DELETE", "/api/keys/fake-id", env, { cookie, origin: EVIL });
    expect(res.status).toBe(403);
  });
});

// ─── 5. API Key authentication on /api/auth/me and /api/invites ──────────────

describe("API key authentication — Bearer and X-API-Key", () => {
  let db: MockDB;
  let env: ReturnType<typeof makeEnv>;
  let rawKey: string;

  beforeEach(async () => {
    db = new MockDB();
    db.addUser(userA);
    db.addInvite(inviteForA);
    const result = await makeTestApiKey(db, userA.id);
    rawKey = result.rawKey;
    env = makeEnv(db);
  });

  it("GET /api/auth/me via Authorization: Bearer → 200 with user", async () => {
    const res = await appFetch("GET", "/api/auth/me", env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.user.id).toBe(userA.id);
    expect(body.user.email).toBe(userA.email);
  });

  it("GET /api/auth/me via X-API-Key → 200 with user", async () => {
    const res = await appFetch("GET", "/api/auth/me", env, { xApiKey: rawKey });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.user.id).toBe(userA.id);
  });

  it("GET /api/invites via Bearer → 200 with user's invites", async () => {
    const res = await appFetch("GET", "/api/invites", env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.invites).toHaveLength(1);
    expect(body.invites[0].slug).toBe(inviteForA.slug);
  });

  it("GET /api/invites/:slug via Bearer → 200", async () => {
    const res = await appFetch("GET", `/api/invites/${inviteForA.slug}`, env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.invite.slug).toBe(inviteForA.slug);
  });

  it("POST /api/invites via Bearer (no Origin header) → 201", async () => {
    const res = await appFetch("POST", "/api/invites", env, {
      authHeader: `Bearer ${rawKey}`,
      body: {
        slug: "new-api-invite",
        title: "API Created",
        theme: "playful-pastel",
        config: validConfig,
      },
    });
    expect(res.status).toBe(201);
    const body = await res.json() as any;
    expect(body.invite.slug).toBe("new-api-invite");
  });

  it("PUT /api/invites/:slug via Bearer → 200", async () => {
    const res = await appFetch("PUT", `/api/invites/${inviteForA.slug}`, env, {
      authHeader: `Bearer ${rawKey}`,
      body: { title: "Updated via API", theme: "cozy-coffee", config: validConfig, isActive: true },
    });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.invite.title).toBe("Updated via API");
  });

  it("DELETE /api/invites/:slug via Bearer → 200", async () => {
    const res = await appFetch("DELETE", `/api/invites/${inviteForA.slug}`, env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
  });

  it("GET /api/invites/:slug/responses via Bearer → 200", async () => {
    const res = await appFetch("GET", `/api/invites/${inviteForA.slug}/responses`, env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.responses).toEqual([]);
  });
});

// ─── 6. Invalid / deleted API key → 401 ──────────────────────────────────────

describe("Invalid or deleted API key → 401", () => {
  it("unknown token → 401", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const res = await appFetch("GET", "/api/auth/me", env, { authHeader: "Bearer di_invalidtoken" });
    expect(res.status).toBe(401);
  });

  it("valid session cookie ignored if invalid API key header is present → 401", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);
    // Both valid cookie AND invalid API key header — API key takes precedence → 401
    const res = await appFetch("GET", "/api/auth/me", env, {
      cookie,
      authHeader: "Bearer di_badinvalidkey000000000000000000000000000000000000",
    });
    expect(res.status).toBe(401);
  });

  it("deleted key → 401 on subsequent requests", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey, keyId } = await makeTestApiKey(db, userA.id);
    const env = makeEnv(db);

    // Verify it works
    const before = await appFetch("GET", "/api/auth/me", env, { authHeader: `Bearer ${rawKey}` });
    expect(before.status).toBe(200);

    // Delete the key from the mock db directly
    const key = db.apiKeys.get(keyId)!;
    db.apiKeys.delete(keyId);
    db.apiKeyHashIndex.delete(key.key_hash);

    // Should now 401
    const after = await appFetch("GET", "/api/auth/me", env, { authHeader: `Bearer ${rawKey}` });
    expect(after.status).toBe(401);
  });
});

// ─── 7. owner_id isolation with API keys ─────────────────────────────────────

describe("owner_id isolation with API keys", () => {
  it("user B's API key cannot access user A's invite → 404", async () => {
    const db = new MockDB();
    db.addUser(userA);
    db.addUser(userB);
    db.addInvite(inviteForA);
    const { rawKey: rawKeyB } = await makeTestApiKey(db, userB.id, "User B Key");
    const env = makeEnv(db);

    const res = await appFetch("GET", `/api/invites/${inviteForA.slug}`, env, { authHeader: `Bearer ${rawKeyB}` });
    expect(res.status).toBe(404);
  });

  it("user B's API key cannot delete user A's invite → 404", async () => {
    const db = new MockDB();
    db.addUser(userA);
    db.addUser(userB);
    db.addInvite(inviteForA);
    const { rawKey: rawKeyB } = await makeTestApiKey(db, userB.id, "User B Key");
    const env = makeEnv(db);

    const res = await appFetch("DELETE", `/api/invites/${inviteForA.slug}`, env, { authHeader: `Bearer ${rawKeyB}` });
    expect(res.status).toBe(404);
  });
});

// ─── 8. CSRF: API key mutation with foreign Origin succeeds; session mutation fails ──

describe("CSRF: API key vs session mutation with foreign Origin", () => {
  const EVIL = "https://evil.example";

  it("POST /api/invites via API key with foreign Origin → 201 (no CSRF needed)", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey } = await makeTestApiKey(db, userA.id);
    const env = makeEnv(db);

    const res = await appFetch("POST", "/api/invites", env, {
      authHeader: `Bearer ${rawKey}`,
      origin: EVIL,
      body: { slug: "api-key-origin-test", title: "Test", theme: "playful-pastel", config: validConfig },
    });
    expect(res.status).toBe(201);
  });

  it("POST /api/invites via session with foreign Origin → 403", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);

    const res = await appFetch("POST", "/api/invites", env, {
      cookie,
      origin: EVIL,
      body: { slug: "session-evil-origin", title: "Test", theme: "playful-pastel", config: validConfig },
    });
    expect(res.status).toBe(403);
  });
});

// ─── 9. Empty/whitespace Bearer or X-API-Key → 401 even with valid session ────

describe("Empty/whitespace API key header → 401 (no cookie fallback)", () => {
  it("Authorization: Bearer <spaces> + valid cookie → 401", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);

    const res = await appFetch("GET", "/api/auth/me", env, {
      cookie,
      authHeader: "Bearer   ",
    });
    expect(res.status).toBe(401);
  });

  it("X-API-Key: <spaces> + valid cookie → 401", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);

    const res = await appFetch("GET", "/api/auth/me", env, {
      cookie,
      xApiKey: "   ",
    });
    expect(res.status).toBe(401);
  });

  it("Authorization: Bearer (no token at all) → 401", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const env = makeEnv(db);

    const res = await appFetch("GET", "/api/auth/me", env, { authHeader: "Bearer " });
    expect(res.status).toBe(401);
  });
});

// ─── 10. Cross-user isolation on GET /api/keys and DELETE /api/keys/:id ───────

describe("Cross-user isolation on GET /api/keys and DELETE /api/keys/:id", () => {
  it("GET /api/keys returns only own keys (not other user's)", async () => {
    const db = new MockDB();
    db.addUser(userA);
    db.addUser(userB);
    await makeTestApiKey(db, userA.id, "A Key");
    const env = makeEnv(db);
    const cookieB = await authCookie(userB.id, userB.email);

    const res = await appFetch("GET", "/api/keys", env, { cookie: cookieB, origin: APP_URL });
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.keys).toHaveLength(0);
  });

  it("DELETE /api/keys/:id on another user's key → 404", async () => {
    const db = new MockDB();
    db.addUser(userA);
    db.addUser(userB);
    const { keyId } = await makeTestApiKey(db, userA.id, "A Key");
    const env = makeEnv(db);
    const cookieB = await authCookie(userB.id, userB.email);

    const res = await appFetch("DELETE", `/api/keys/${keyId}`, env, { cookie: cookieB, origin: APP_URL });
    expect(res.status).toBe(404);
  });
});

// ─── 11. MAX_KEYS_PER_USER (20) limit enforcement ─────────────────────────────

describe("MAX_KEYS_PER_USER limit", () => {
  it("creating 21st API key → 400 LIMIT_EXCEEDED", async () => {
    const db = new MockDB();
    db.addUser(userA);
    // Pre-populate 20 keys
    for (let i = 0; i < 20; i++) {
      const { keyHash } = await (await import("../src/worker/repositories/apiKeys")).generateApiKey();
      db.addApiKey({
        id: `key-${i}`,
        user_id: userA.id,
        name: `Key ${i}`,
        key_prefix: "di_000000000",
        key_hash: keyHash + String(i),
        last_used_at: null,
        created_at: "2026-01-01T00:00:00.000Z",
      });
    }
    const env = makeEnv(db);
    const cookie = await authCookie(userA.id, userA.email);

    const res = await appFetch("POST", "/api/keys", env, {
      cookie,
      origin: APP_URL,
      body: { name: "Overflow Key" },
    });
    expect(res.status).toBe(400);
    const body = await res.json() as any;
    expect(body.error.code).toBe("LIMIT_EXCEEDED");
  });
});

// ─── 12. last_used_at updated on API key usage ────────────────────────────────

describe("last_used_at updated on API key usage", () => {
  it("last_used_at is null before first use, non-null after", async () => {
    const db = new MockDB();
    db.addUser(userA);
    const { rawKey, keyId } = await makeTestApiKey(db, userA.id);
    expect(db.apiKeys.get(keyId)!.last_used_at).toBeNull();
    const env = makeEnv(db);

    const res = await appFetch("GET", "/api/auth/me", env, { authHeader: `Bearer ${rawKey}` });
    expect(res.status).toBe(200);

    // Allow fire-and-forget microtasks to settle
    await new Promise((r) => setTimeout(r, 0));

    expect(db.apiKeys.get(keyId)!.last_used_at).not.toBeNull();
  });
});

// ─── 13. GET /SKILL.md redirect ───────────────────────────────────────────────

describe("GET /SKILL.md redirect", () => {
  it("GET /SKILL.md → 301 redirect to /skill.md", async () => {
    const db = new MockDB();
    const env = makeEnv(db);
    const res = await appFetch("GET", "/SKILL.md", env);
    expect(res.status).toBe(301);
    const location = res.headers.get("Location") ?? "";
    expect(location).toContain("/skill.md");
  });
});
