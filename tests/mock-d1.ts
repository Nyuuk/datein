// @ts-nocheck — in-memory D1 mock for Vitest (no native deps required)

export interface UserRow {
  id: string; google_sub: string; email: string; name: string;
  avatar_url: string | null; created_at: string;
}

export interface ApiKeyRow {
  id: string; user_id: string; name: string; key_prefix: string;
  key_hash: string; last_used_at: string | null; created_at: string;
}

export interface InviteRow {
  id: string; slug: string; owner_id: string; theme: string; title: string;
  config_json: string; is_active: number; created_at: string; updated_at: string;
}

export interface ResponseRow {
  id: string; invite_id: string; slug: string; owner_id: string;
  respondent_name: string | null; answers_json: string; submitted_at: string;
}

export class MockDB {
  users = new Map<string, UserRow>();
  invites = new Map<string, InviteRow>();
  slugIndex = new Map<string, string>(); // slug → invite id
  responses = new Map<string, ResponseRow>();
  apiKeys = new Map<string, ApiKeyRow>();
  apiKeyHashIndex = new Map<string, string>(); // key_hash → key id

  addUser(u: UserRow) { this.users.set(u.id, u); }
  addInvite(i: InviteRow) { this.invites.set(i.id, i); this.slugIndex.set(i.slug, i.id); }
  addResponse(r: ResponseRow) { this.responses.set(r.id, r); }
  addApiKey(k: ApiKeyRow) { this.apiKeys.set(k.id, k); this.apiKeyHashIndex.set(k.key_hash, k.id); }
}

class MockStmt {
  private args: unknown[] = [];
  constructor(private sql: string, private db: MockDB) {}

  bind(...args: unknown[]) { this.args = args; return this; }
  async first() { return this._exec().first; }
  async all() { return { results: this._exec().all }; }
  async run() { return { meta: { changes: this._exec().changes } }; }

  private _exec(): { first: unknown; all: unknown[]; changes: number } {
    const s = this.sql.trim().replace(/\s+/g, " ");
    const a = this.args;

    // ── Users ─────────────────────────────────────────────────────────────
    if (s.startsWith("SELECT * FROM users WHERE id =")) {
      const r = [...this.db.users.values()].find(u => u.id === a[0]) ?? null;
      return { first: r, all: r ? [r] : [], changes: 0 };
    }
    if (s.startsWith("SELECT * FROM users WHERE google_sub =")) {
      const r = [...this.db.users.values()].find(u => u.google_sub === a[0]) ?? null;
      return { first: r, all: r ? [r] : [], changes: 0 };
    }
    if (s.startsWith("SELECT * FROM users WHERE email =")) {
      const r = [...this.db.users.values()].find(u => u.email === a[0]) ?? null;
      return { first: r, all: r ? [r] : [], changes: 0 };
    }
    if (s.startsWith("INSERT INTO users")) {
      const [id, google_sub, email, name, avatar_url, created_at] = a as [string, string, string, string, string | null, string];
      this.db.users.set(id, { id, google_sub, email, name, avatar_url, created_at });
      return { first: null, all: [], changes: 1 };
    }
    if (s.startsWith("UPDATE users SET google_sub")) {
      const [google_sub, name, avatar_url, id] = a as [string, string, string | null, string];
      const u = this.db.users.get(id);
      if (u) { u.google_sub = google_sub; u.name = name; u.avatar_url = avatar_url; }
      return { first: null, all: [], changes: u ? 1 : 0 };
    }
    if (s.startsWith("UPDATE users SET")) {
      const [name, avatar_url, id] = a as [string, string | null, string];
      const u = this.db.users.get(id);
      if (u) { u.name = name; u.avatar_url = avatar_url; }
      return { first: null, all: [], changes: u ? 1 : 0 };
    }

    // ── Invites ───────────────────────────────────────────────────────────
    if (s.startsWith("SELECT i.*")) {
      // listInvitesByOwner with response_count
      const ownerId = a[0] as string;
      const rows = [...this.db.invites.values()]
        .filter(i => i.owner_id === ownerId)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .map(i => ({
          ...i,
          response_count: [...this.db.responses.values()].filter(r => r.invite_id === i.id).length,
        }));
      return { first: rows[0] ?? null, all: rows, changes: 0 };
    }
    if (s.startsWith("SELECT * FROM invites WHERE slug = ? AND owner_id =")) {
      const [slug, ownerId] = a as [string, string];
      const id = this.db.slugIndex.get(slug);
      const inv = id ? this.db.invites.get(id) : undefined;
      const r = (inv && inv.owner_id === ownerId) ? inv : null;
      return { first: r, all: r ? [r] : [], changes: 0 };
    }
    if (s.startsWith("SELECT slug, theme, title, config_json, is_active FROM invites WHERE slug = ? AND is_active")) {
      const slug = a[0] as string;
      const id = this.db.slugIndex.get(slug);
      const inv = id ? this.db.invites.get(id) : undefined;
      if (!inv || inv.is_active !== 1) return { first: null, all: [], changes: 0 };
      const r = { slug: inv.slug, theme: inv.theme, title: inv.title, config_json: inv.config_json, is_active: inv.is_active };
      return { first: r, all: [r], changes: 0 };
    }
    if (s.startsWith("SELECT id, slug, owner_id, config_json FROM invites WHERE slug = ? AND is_active")) {
      const slug = a[0] as string;
      const id = this.db.slugIndex.get(slug);
      const inv = id ? this.db.invites.get(id) : undefined;
      if (!inv || inv.is_active !== 1) return { first: null, all: [], changes: 0 };
      const r = { id: inv.id, slug: inv.slug, owner_id: inv.owner_id, config_json: inv.config_json };
      return { first: r, all: [r], changes: 0 };
    }
    if (s.startsWith("SELECT id FROM invites WHERE slug =")) {
      const slug = a[0] as string;
      const id = this.db.slugIndex.get(slug);
      const r = id ? { id } : null;
      return { first: r, all: r ? [r] : [], changes: 0 };
    }
    if (s.startsWith("INSERT INTO invites")) {
      const [id, slug, owner_id, theme, title, config_json, is_active, created_at, updated_at] =
        a as [string, string, string, string, string, string, number, string, string];
      const inv: InviteRow = { id, slug, owner_id, theme, title, config_json, is_active, created_at, updated_at };
      this.db.invites.set(id, inv);
      this.db.slugIndex.set(slug, id);
      return { first: null, all: [], changes: 1 };
    }
    if (s.startsWith("UPDATE invites SET")) {
      const [theme, title, config_json, is_active, updated_at, slug, owner_id] =
        a as [string, string, string, number, string, string, string];
      const id = this.db.slugIndex.get(slug);
      const inv = id ? this.db.invites.get(id) : undefined;
      if (inv && inv.owner_id === owner_id) {
        Object.assign(inv, { theme, title, config_json, is_active, updated_at });
        return { first: null, all: [], changes: 1 };
      }
      return { first: null, all: [], changes: 0 };
    }
    if (s.startsWith("DELETE FROM invites")) {
      const [slug, owner_id] = a as [string, string];
      const id = this.db.slugIndex.get(slug);
      const inv = id ? this.db.invites.get(id) : undefined;
      if (inv && inv.owner_id === owner_id) {
        this.db.invites.delete(id!);
        this.db.slugIndex.delete(slug);
        for (const [rid, r] of this.db.responses) {
          if (r.invite_id === id) this.db.responses.delete(rid);
        }
        return { first: null, all: [], changes: 1 };
      }
      return { first: null, all: [], changes: 0 };
    }

    // ── API Keys ──────────────────────────────────────────────────────────
    if (s.startsWith("INSERT INTO api_keys")) {
      const [id, user_id, name, key_prefix, key_hash, created_at] =
        a as [string, string, string, string, string, string];
      const key: ApiKeyRow = { id, user_id, name, key_prefix, key_hash, last_used_at: null, created_at };
      this.db.apiKeys.set(id, key);
      this.db.apiKeyHashIndex.set(key_hash, id);
      return { first: null, all: [], changes: 1 };
    }
    if (s.startsWith("SELECT id, user_id, name, key_prefix, last_used_at, created_at FROM api_keys WHERE user_id")) {
      const userId = a[0] as string;
      const rows = [...this.db.apiKeys.values()]
        .filter(k => k.user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(k => ({ id: k.id, user_id: k.user_id, name: k.name, key_prefix: k.key_prefix, last_used_at: k.last_used_at, created_at: k.created_at }));
      return { first: rows[0] ?? null, all: rows, changes: 0 };
    }
    if (s.startsWith("SELECT COUNT(*) as count FROM api_keys WHERE user_id")) {
      const userId = a[0] as string;
      const count = [...this.db.apiKeys.values()].filter(k => k.user_id === userId).length;
      return { first: { count }, all: [{ count }], changes: 0 };
    }
    if (s.startsWith("SELECT ak.id, ak.user_id, ak.name, ak.key_prefix, ak.key_hash, ak.last_used_at, ak.created_at, u.email, u.name as user_name, u.avatar_url, u.created_at as user_created_at FROM api_keys ak JOIN users u")) {
      const keyHash = a[0] as string;
      const keyId = this.db.apiKeyHashIndex.get(keyHash);
      const key = keyId ? this.db.apiKeys.get(keyId) : undefined;
      if (!key) return { first: null, all: [], changes: 0 };
      const user = this.db.users.get(key.user_id);
      if (!user) return { first: null, all: [], changes: 0 };
      const row = {
        id: key.id, user_id: key.user_id, name: key.name, key_prefix: key.key_prefix,
        key_hash: key.key_hash, last_used_at: key.last_used_at, created_at: key.created_at,
        email: user.email, user_name: user.name, avatar_url: user.avatar_url, user_created_at: user.created_at,
      };
      return { first: row, all: [row], changes: 0 };
    }
    if (s.startsWith("UPDATE api_keys SET last_used_at")) {
      const [last_used_at, id] = a as [string, string];
      const key = this.db.apiKeys.get(id);
      if (key) key.last_used_at = last_used_at;
      return { first: null, all: [], changes: key ? 1 : 0 };
    }
    if (s.startsWith("DELETE FROM api_keys WHERE id")) {
      const [id, user_id] = a as [string, string];
      const key = this.db.apiKeys.get(id);
      if (key && key.user_id === user_id) {
        this.db.apiKeys.delete(id);
        this.db.apiKeyHashIndex.delete(key.key_hash);
        return { first: null, all: [], changes: 1 };
      }
      return { first: null, all: [], changes: 0 };
    }

    // ── Responses ─────────────────────────────────────────────────────────
    if (s.startsWith("SELECT * FROM responses WHERE invite_id = ? AND owner_id =")) {
      const [invite_id, owner_id] = a as [string, string];
      const rows = [...this.db.responses.values()]
        .filter(r => r.invite_id === invite_id && r.owner_id === owner_id)
        .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
      return { first: rows[0] ?? null, all: rows, changes: 0 };
    }
    if (s.startsWith("INSERT INTO responses")) {
      const [id, invite_id, slug, owner_id, respondent_name, answers_json, submitted_at] =
        a as [string, string, string, string, string | null, string, string];
      this.db.responses.set(id, { id, invite_id, slug, owner_id, respondent_name, answers_json, submitted_at });
      return { first: null, all: [], changes: 1 };
    }

    console.warn("[MockDB] Unhandled SQL:", s.slice(0, 80));
    return { first: null, all: [], changes: 0 };
  }
}

export function createMockD1(db: MockDB): any {
  return {
    prepare: (sql: string) => new MockStmt(sql, db),
    batch: async () => [],
    dump: async () => new ArrayBuffer(0),
    exec: async () => ({ count: 0, duration: 0 }),
  };
}
