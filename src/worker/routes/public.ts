import { Hono } from "hono";
import type { AppBindings } from "../env";
import { newId } from "../lib/id";
import {
  findActiveInviteForRespond,
  findPublicActiveInviteBySlug,
} from "../repositories/invites";
import { createResponse } from "../repositories/responses";
import { submitResponseSchema, validateAnswersAgainstConfig } from "../../shared/schemas";

const publicRoutes = new Hono<AppBindings>();

publicRoutes.get("/invites/:slug", async (c) => {
  const { slug } = c.req.param();
  const invite = await findPublicActiveInviteBySlug(c.env.DB, slug);
  if (!invite) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found or inactive" } }, 404);
  }
  return c.json({
    invite: {
      slug: invite.slug,
      theme: invite.theme,
      title: invite.title,
      config: invite.config,
      isActive: invite.isActive,
    },
  });
});

publicRoutes.post("/invites/:slug/respond", async (c) => {
  const { slug } = c.req.param();

  const invite = await findActiveInviteForRespond(c.env.DB, slug);
  if (!invite) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found or inactive" } }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } }, 400);
  }

  const parsed = submitResponseSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: parsed.error.flatten() } },
      400,
    );
  }

  const { respondentName, answers } = parsed.data;
  const validation = validateAnswersAgainstConfig(
    invite.config,
    answers,
    respondentName ?? "",
  );
  if (!validation.valid) {
    return c.json(
      { error: { code: "VALIDATION_ERROR", message: validation.error ?? "Invalid answers" } },
      400,
    );
  }

  const result = await createResponse(c.env.DB, {
    id: newId(),
    inviteId: invite.id,
    slug: invite.slug,
    ownerId: invite.ownerId,
    respondentName: respondentName ?? null,
    answersJson: JSON.stringify(answers),
  });

  return c.json({ ok: true, id: result.id, submittedAt: result.submittedAt }, 201);
});

export default publicRoutes;
