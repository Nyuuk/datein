export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  REGISTERED_ALLOW?: string;
  APP_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  JWT_SECRET?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
}

export type AppBindings = {
  Bindings: Env;
  Variables: {
    user: AuthUser;
    authType: "session" | "api_key";
  };
};
