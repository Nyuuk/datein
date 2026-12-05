import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../env";
import { newId } from "../lib/id";
import { checkOrigin } from "../lib/origin";
import { requireSessionAuth } from "../middleware/auth";
import {
  generateApiKey,
  createApiKey,
  listApiKeysByUser,
  countApiKeysByUser,
  deleteApiKeyByIdAndOwner,
} from "../repositories/apiKeys";

const MAX_KEYS_PER_USER = 20;

const createKeySchema = z.object({
  name: z.string().trim().min(1).max(60),
});

const keysRoutes = new Hono<AppBindings>();

keysRoutes.use("*", requireSessionAuth);

keysRoutes.get("/", async (c) => {
  const user = c.get("user");
  const keys = await listApiKeysByUser(c.env.DB, user.id);
  return c.json({
    keys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
    })),
  });
});

keysRoutes.post("/", async (c) => {
  if (!checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }

  const user = c.get("user");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } }, 400);
  }

  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: parsed.error.flatten() } },
      400,
    );
  }

  const count = await countApiKeysByUser(c.env.DB, user.id);
  if (count >= MAX_KEYS_PER_USER) {
    return c.json(
      { error: { code: "LIMIT_EXCEEDED", message: `Maximum ${MAX_KEYS_PER_USER} API keys per user` } },
      400,
    );
  }

  const { rawKey, keyPrefix, keyHash } = await generateApiKey();
  const key = await createApiKey(c.env.DB, {
    id: newId(),
    userId: user.id,
    name: parsed.data.name,
    keyPrefix,
    keyHash,
  });

  return c.json(
    {
      apiKey: {
        id: key.id,
        name: key.name,
        keyPrefix: key.keyPrefix,
        createdAt: key.createdAt,
      },
      key: rawKey,
    },
    201,
  );
});

keysRoutes.delete("/:id", async (c) => {
  if (!checkOrigin(c)) {
    return c.json({ error: { code: "FORBIDDEN", message: "Origin mismatch" } }, 403);
  }

  const user = c.get("user");
  const { id } = c.req.param();
  const deleted = await deleteApiKeyByIdAndOwner(c.env.DB, id, user.id);
  if (!deleted) {
    return c.json({ error: { code: "NOT_FOUND", message: "API key not found" } }, 404);
  }
  return c.json({ ok: true });
});

export default keysRoutes;
