import type { AnswersMap } from "../../shared/theme-contract";

interface ResponseRow {
  id: string;
  invite_id: string;
  slug: string;
  owner_id: string;
  respondent_name: string | null;
  answers_json: string;
  submitted_at: string;
}

export interface InviteResponse {
  id: string;
  inviteId: string;
  slug: string;
  ownerId: string;
  respondentName: string | null;
  answers: AnswersMap;
  submittedAt: string;
}

function mapResponse(row: ResponseRow): InviteResponse {
  return {
    id: row.id,
    inviteId: row.invite_id,
    slug: row.slug,
    ownerId: row.owner_id,
    respondentName: row.respondent_name,
    answers: JSON.parse(row.answers_json) as AnswersMap,
    submittedAt: row.submitted_at,
  };
}

export async function listResponsesByInviteAndOwner(
  db: D1Database,
  inviteId: string,
  ownerId: string,
): Promise<InviteResponse[]> {
  const result = await db
    .prepare(
      "SELECT * FROM responses WHERE invite_id = ? AND owner_id = ? ORDER BY submitted_at DESC",
    )
    .bind(inviteId, ownerId)
    .all<ResponseRow>();
  return (result.results ?? []).map(mapResponse);
}

export async function createResponse(
  db: D1Database,
  data: {
    id: string;
    inviteId: string;
    slug: string;
    ownerId: string;
    respondentName: string | null;
    answersJson: string;
  },
): Promise<{ id: string; submittedAt: string }> {
  const now = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO responses (id, invite_id, slug, owner_id, respondent_name, answers_json, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(data.id, data.inviteId, data.slug, data.ownerId, data.respondentName, data.answersJson, now)
    .run();
  return { id: data.id, submittedAt: now };
}
