import type { InviteConfig } from "../../shared/theme-contract";

interface InviteRow {
  id: string;
  slug: string;
  owner_id: string;
  theme: string;
  title: string;
  config_json: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface InviteWithCountRow extends InviteRow {
  response_count: number;
}

export interface InviteRecord {
  id: string;
  slug: string;
  ownerId: string;
  theme: string;
  title: string;
  config: InviteConfig;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InviteSummary extends InviteRecord {
  responseCount: number;
}

export interface PublicInvite {
  slug: string;
  theme: string;
  title: string;
  config: InviteConfig;
  isActive: boolean;
}

export interface InviteForRespond {
  id: string;
  slug: string;
  ownerId: string;
  config: InviteConfig;
}

function mapInvite(row: InviteRow): InviteRecord {
  return {
    id: row.id,
    slug: row.slug,
    ownerId: row.owner_id,
    theme: row.theme,
    title: row.title,
    config: JSON.parse(row.config_json) as InviteConfig,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listInvitesByOwner(
  db: D1Database,
  ownerId: string,
): Promise<InviteSummary[]> {
  const result = await db
    .prepare(
      `SELECT i.*,
        (SELECT COUNT(*) FROM responses r WHERE r.invite_id = i.id) AS response_count
       FROM invites i
       WHERE i.owner_id = ?
       ORDER BY i.updated_at DESC`,
    )
    .bind(ownerId)
    .all<InviteWithCountRow>();

  return (result.results ?? []).map((row) => ({
    ...mapInvite(row),
    responseCount: row.response_count,
  }));
}

export async function findInviteBySlugAndOwner(
  db: D1Database,
  slug: string,
  ownerId: string,
): Promise<InviteRecord | null> {
  const row = await db
    .prepare("SELECT * FROM invites WHERE slug = ? AND owner_id = ?")
    .bind(slug, ownerId)
    .first<InviteRow>();
  return row ? mapInvite(row) : null;
}

export async function findPublicActiveInviteBySlug(
  db: D1Database,
  slug: string,
): Promise<PublicInvite | null> {
  const row = await db
    .prepare(
      "SELECT slug, theme, title, config_json, is_active FROM invites WHERE slug = ? AND is_active = 1",
    )
    .bind(slug)
    .first<Pick<InviteRow, "slug" | "theme" | "title" | "config_json" | "is_active">>();

  if (!row) return null;
  return {
    slug: row.slug,
    theme: row.theme,
    title: row.title,
    config: JSON.parse(row.config_json) as InviteConfig,
    isActive: row.is_active === 1,
  };
}

export async function findActiveInviteForRespond(
  db: D1Database,
  slug: string,
): Promise<InviteForRespond | null> {
  const row = await db
    .prepare(
      "SELECT id, slug, owner_id, config_json FROM invites WHERE slug = ? AND is_active = 1",
    )
    .bind(slug)
    .first<Pick<InviteRow, "id" | "slug" | "owner_id" | "config_json">>();

  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    ownerId: row.owner_id,
    config: JSON.parse(row.config_json) as InviteConfig,
  };
}

export async function createInvite(
  db: D1Database,
  data: {
    id: string;
    slug: string;
    ownerId: string;
    theme: string;
    title: string;
    configJson: string;
    isActive: boolean;
  },
): Promise<InviteRecord> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO invites (id, slug, owner_id, theme, title, config_json, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      data.id,
      data.slug,
      data.ownerId,
      data.theme,
      data.title,
      data.configJson,
      data.isActive ? 1 : 0,
      now,
      now,
    )
    .run();

  return {
    id: data.id,
    slug: data.slug,
    ownerId: data.ownerId,
    theme: data.theme,
    title: data.title,
    config: JSON.parse(data.configJson) as InviteConfig,
    isActive: data.isActive,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateInviteBySlugAndOwner(
  db: D1Database,
  slug: string,
  ownerId: string,
  updates: {
    theme: string;
    title: string;
    configJson: string;
    isActive: boolean;
  },
): Promise<InviteRecord | null> {
  const existing = await findInviteBySlugAndOwner(db, slug, ownerId);
  if (!existing) return null;

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE invites SET theme = ?, title = ?, config_json = ?, is_active = ?, updated_at = ?
       WHERE slug = ? AND owner_id = ?`,
    )
    .bind(updates.theme, updates.title, updates.configJson, updates.isActive ? 1 : 0, now, slug, ownerId)
    .run();

  return {
    ...existing,
    theme: updates.theme,
    title: updates.title,
    config: JSON.parse(updates.configJson) as InviteConfig,
    isActive: updates.isActive,
    updatedAt: now,
  };
}

export async function deleteInviteBySlugAndOwner(
  db: D1Database,
  slug: string,
  ownerId: string,
): Promise<boolean> {
  const result = await db
    .prepare("DELETE FROM invites WHERE slug = ? AND owner_id = ?")
    .bind(slug, ownerId)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}
