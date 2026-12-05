import { Hono } from "hono";
import type { AppBindings } from "../env";
import { newId } from "../lib/id";
import { checkOrigin } from "../lib/origin";
import { requireAuth } from "../middleware/auth";
import {
  createInvite,
  deleteInviteBySlugAndOwner,
  findInviteBySlugAndOwner,
  listInvitesByOwner,
  updateInviteBySlugAndOwner,
} from "../repositories/invites";
import { listResponsesByInviteAndOwner } from "../repositories/responses";
import { createInviteSchema, updateInviteSchema } from "../../shared/schemas";

const inviteRoutes = new Hono<AppBindings>();

inviteRoutes.use("*", requireAuth);

inviteRoutes.get("/", async (c) => {
  const user = c.get("user");
  const invites = await listInvitesByOwner(c.env.DB, user.id);
  return c.json({ invites });
});

inviteRoutes.post("/", async (c) => {
  if (c.get("authType") !== "api_key" && !checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }
  const user = c.get("user");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } }, 400);
  }

  const parsed = createInviteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: parsed.error.flatten() } },
      400,
    );
  }

  const { slug, title, theme, config, isActive } = parsed.data;

  const existing = await c.env.DB
    .prepare("SELECT id FROM invites WHERE slug = ?")
    .bind(slug)
    .first<{ id: string }>();
  if (existing) {
    return c.json({ error: { code: "SLUG_TAKEN", message: `Slug '${slug}' is already taken` } }, 409);
  }

  let invite;
  try {
    invite = await createInvite(c.env.DB, {
      id: newId(),
      slug,
      ownerId: user.id,
      theme,
      title,
      configJson: JSON.stringify(config),
      isActive: isActive ?? true,
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE constraint")) {
      return c.json({ error: { code: "SLUG_TAKEN", message: `Slug '${slug}' is already taken` } }, 409);
    }
    throw err;
  }

  return c.json({ invite }, 201);
});

inviteRoutes.get("/:slug", async (c) => {
  const user = c.get("user");
  const { slug } = c.req.param();
  const invite = await findInviteBySlugAndOwner(c.env.DB, slug, user.id);
  if (!invite) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found" } }, 404);
  }
  return c.json({ invite });
});

inviteRoutes.put("/:slug", async (c) => {
  if (c.get("authType") !== "api_key" && !checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }
  const user = c.get("user");
  const { slug } = c.req.param();

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } }, 400);
  }

  const parsed = updateInviteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: parsed.error.flatten() } },
      400,
    );
  }

  const invite = await updateInviteBySlugAndOwner(c.env.DB, slug, user.id, {
    theme: parsed.data.theme,
    title: parsed.data.title,
    configJson: JSON.stringify(parsed.data.config),
    isActive: parsed.data.isActive,
  });

  if (!invite) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found" } }, 404);
  }

  return c.json({ invite });
});

inviteRoutes.delete("/:slug", async (c) => {
  if (c.get("authType") !== "api_key" && !checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }
  const user = c.get("user");
  const { slug } = c.req.param();
  const deleted = await deleteInviteBySlugAndOwner(c.env.DB, slug, user.id);
  if (!deleted) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found" } }, 404);
  }
  return c.json({ ok: true });
});

inviteRoutes.get("/:slug/responses", async (c) => {
  const user = c.get("user");
  const { slug } = c.req.param();

  const invite = await findInviteBySlugAndOwner(c.env.DB, slug, user.id);
  if (!invite) {
    return c.json({ error: { code: "NOT_FOUND", message: "Invite not found" } }, 404);
  }

  const responses = await listResponsesByInviteAndOwner(c.env.DB, invite.id, user.id);

  return c.json({
    invite: { slug: invite.slug, title: invite.title, config: invite.config },
    responses,
  });
});

export default inviteRoutes;
