interface UserRow {
  id: string;
  google_sub: string;
  email: string;
  name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface User {
  id: string;
  googleSub: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    googleSub: row.google_sub,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}

export async function findUserById(db: D1Database, id: string): Promise<User | null> {
  const row = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
  return row ? mapUser(row) : null;
}

export async function findUserByGoogleSub(db: D1Database, googleSub: string): Promise<User | null> {
  const row = await db
    .prepare("SELECT * FROM users WHERE google_sub = ?")
    .bind(googleSub)
    .first<UserRow>();
  return row ? mapUser(row) : null;
}

export async function findUserByEmail(db: D1Database, email: string): Promise<User | null> {
  const row = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .first<UserRow>();
  return row ? mapUser(row) : null;
}

export async function createUser(
  db: D1Database,
  user: { id: string; googleSub: string; email: string; name: string; avatarUrl: string | null },
): Promise<User> {
  const now = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO users (id, google_sub, email, name, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(user.id, user.googleSub, user.email, user.name, user.avatarUrl, now)
    .run();
  return { ...user, createdAt: now };
}

export async function linkGoogleSub(
  db: D1Database,
  id: string,
  googleSub: string,
  name: string,
  avatarUrl: string | null,
): Promise<void> {
  await db
    .prepare("UPDATE users SET google_sub = ?, name = ?, avatar_url = ? WHERE id = ?")
    .bind(googleSub, name, avatarUrl, id)
    .run();
}

export async function updateUserProfile(
  db: D1Database,
  id: string,
  updates: { name: string; avatarUrl: string | null },
): Promise<void> {
  await db
    .prepare("UPDATE users SET name = ?, avatar_url = ? WHERE id = ?")
    .bind(updates.name, updates.avatarUrl, id)
    .run();
}
