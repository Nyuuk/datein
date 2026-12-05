import type { User } from "./users";

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface ApiKeyRow {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  last_used_at: string | null;
  created_at: string;
}

interface ApiKeyJoinRow {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  last_used_at: string | null;
  created_at: string;
  email: string;
  user_name: string;
  avatar_url: string | null;
  user_created_at: string;
}

function mapApiKey(row: ApiKeyRow): ApiKey {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    keyPrefix: row.key_prefix,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
  };
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function generateApiKey(): Promise<{ rawKey: string; keyPrefix: string; keyHash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const rawKey = `di_${hex}`;
  const keyPrefix = rawKey.slice(0, 12);
  const keyHash = await sha256Hex(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export async function createApiKey(
  db: D1Database,
  params: { id: string; userId: string; name: string; keyPrefix: string; keyHash: string },
): Promise<ApiKey> {
  const now = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO api_keys (id, user_id, name, key_prefix, key_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(params.id, params.userId, params.name, params.keyPrefix, params.keyHash, now)
    .run();
  return { id: params.id, userId: params.userId, name: params.name, keyPrefix: params.keyPrefix, lastUsedAt: null, createdAt: now };
}

export async function listApiKeysByUser(db: D1Database, userId: string): Promise<ApiKey[]> {
  const result = await db
    .prepare("SELECT id, user_id, name, key_prefix, last_used_at, created_at FROM api_keys WHERE user_id = ? ORDER BY created_at DESC")
    .bind(userId)
    .all<ApiKeyRow>();
  return result.results.map(mapApiKey);
}

export async function countApiKeysByUser(db: D1Database, userId: string): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) as count FROM api_keys WHERE user_id = ?")
    .bind(userId)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

export async function findApiKeyWithUserByHash(
  db: D1Database,
  keyHash: string,
): Promise<{ key: ApiKey; user: User } | null> {
  const row = await db
    .prepare(
      "SELECT ak.id, ak.user_id, ak.name, ak.key_prefix, ak.key_hash, ak.last_used_at, ak.created_at, u.email, u.name as user_name, u.avatar_url, u.created_at as user_created_at FROM api_keys ak JOIN users u ON u.id = ak.user_id WHERE ak.key_hash = ?",
    )
    .bind(keyHash)
    .first<ApiKeyJoinRow>();

  if (!row) return null;

  const key: ApiKey = {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    keyPrefix: row.key_prefix,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
  };

  const user: User = {
    id: row.user_id,
    googleSub: "",
    email: row.email,
    name: row.user_name,
    avatarUrl: row.avatar_url,
    createdAt: row.user_created_at,
  };

  return { key, user };
}

export async function touchApiKeyLastUsed(db: D1Database, keyId: string): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?")
    .bind(now, keyId)
    .run();
}

export async function deleteApiKeyByIdAndOwner(
  db: D1Database,
  id: string,
  ownerId: string,
): Promise<boolean> {
  const result = await db
    .prepare("DELETE FROM api_keys WHERE id = ? AND user_id = ?")
    .bind(id, ownerId)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}
