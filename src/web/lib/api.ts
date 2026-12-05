import type { InviteConfig, AnswersMap } from "../../shared/theme-contract";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin", ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: { message?: string; details?: unknown } };
    throw new ApiError(res.status, body.error?.message ?? res.statusText, body.error?.details);
  }
  return res.json() as Promise<T>;
}

function json(method: string, body: unknown, init?: RequestInit): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...init,
  };
}

// ── Types ───────────────────────────────────────────────────────────────────

export interface ApiUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApiInviteSummary {
  id: string;
  slug: string;
  ownerId: string;
  theme: string;
  title: string;
  config: InviteConfig;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  responseCount: number;
}

export type ApiInviteDetail = ApiInviteSummary;

export interface ApiInviteResponse {
  id: string;
  inviteId: string;
  slug: string;
  ownerId: string;
  respondentName: string | null;
  answers: AnswersMap;
  submittedAt: string;
}

export interface ApiKeyEntry {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface ApiKeyCreated {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
}

export interface ApiPublicInvite {
  slug: string;
  theme: string;
  title: string;
  config: InviteConfig;
  isActive: boolean;
}

// ── Endpoints ───────────────────────────────────────────────────────────────

export const api = {
  getConfig: () => req<{ registeredAllow: boolean }>("/api/config"),

  getMe: () => req<{ user: ApiUser }>("/api/auth/me"),

  logout: () =>
    req<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  listInvites: () => req<{ invites: ApiInviteSummary[] }>("/api/invites"),

  createInvite: (data: {
    slug: string;
    title: string;
    theme: string;
    config: InviteConfig;
    isActive?: boolean;
  }) => req<{ invite: ApiInviteDetail }>("/api/invites", json("POST", data)),

  getInvite: (slug: string) =>
    req<{ invite: ApiInviteDetail }>(`/api/invites/${encodeURIComponent(slug)}`),

  updateInvite: (
    slug: string,
    data: { title: string; theme: string; config: InviteConfig; isActive: boolean },
  ) =>
    req<{ invite: ApiInviteDetail }>(
      `/api/invites/${encodeURIComponent(slug)}`,
      json("PUT", data),
    ),

  deleteInvite: (slug: string) =>
    req<{ ok: boolean }>(`/api/invites/${encodeURIComponent(slug)}`, { method: "DELETE" }),

  listResponses: (slug: string) =>
    req<{ invite: { slug: string; title: string; config: InviteConfig }; responses: ApiInviteResponse[] }>(
      `/api/invites/${encodeURIComponent(slug)}/responses`,
    ),

  getPublicInvite: (slug: string) =>
    req<{ invite: ApiPublicInvite }>(`/api/public/invites/${encodeURIComponent(slug)}`),

  listApiKeys: () =>
    req<{ keys: ApiKeyEntry[] }>("/api/keys"),

  createApiKey: (name: string) =>
    req<{ apiKey: ApiKeyCreated; key: string }>("/api/keys", json("POST", { name })),

  deleteApiKey: (id: string) =>
    req<{ ok: boolean }>(`/api/keys/${encodeURIComponent(id)}`, { method: "DELETE" }),

  submitResponse: (
    slug: string,
    data: { respondentName?: string; answers: AnswersMap },
  ) =>
    req<{ ok: boolean; id: string; submittedAt: string }>(
      `/api/public/invites/${encodeURIComponent(slug)}/respond`,
      json("POST", data),
    ),
};
