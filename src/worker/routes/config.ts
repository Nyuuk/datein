import { Hono } from "hono";
import type { AppBindings } from "../env";
import { isRegistrationAllowed } from "../lib/config";

const configRoutes = new Hono<AppBindings>();

configRoutes.get("/config", (c) => {
  return c.json({ registeredAllow: isRegistrationAllowed(c.env) });
});

export default configRoutes;
