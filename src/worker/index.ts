import { Hono } from "hono";
import type { AppBindings } from "./env";
import configRoutes from "./routes/config";
import authRoutes from "./routes/auth";
import inviteRoutes from "./routes/invites";
import publicRoutes from "./routes/public";
import keysRoutes from "./routes/keys";
import { getAppUrl } from "./lib/config";
import { generateSkillMd } from "./lib/skill";

const app = new Hono<AppBindings>();

app.route("/api", configRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/invites", inviteRoutes);
app.route("/api/public", publicRoutes);
app.route("/api/keys", keysRoutes);

app.get("/skill.md", (c) => {
  const baseUrl = getAppUrl(c.env, c.req.url);
  const content = generateSkillMd(baseUrl);
  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
});

app.get("/SKILL.md", (c) => {
  const baseUrl = getAppUrl(c.env, c.req.url);
  return Response.redirect(`${baseUrl}/skill.md`, 301);
});

app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) {
    return c.json({ error: { code: "NOT_FOUND", message: "API endpoint not found" } }, 404);
  }
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error("Unhandled error:", err.message);
  return c.json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } }, 500);
});

export default app;
