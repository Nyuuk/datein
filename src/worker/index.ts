import { Hono } from "hono";
import type { AppBindings } from "./env";
import configRoutes from "./routes/config";
import authRoutes from "./routes/auth";
import inviteRoutes from "./routes/invites";
import publicRoutes from "./routes/public";

const app = new Hono<AppBindings>();

app.route("/api", configRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/invites", inviteRoutes);
app.route("/api/public", publicRoutes);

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
