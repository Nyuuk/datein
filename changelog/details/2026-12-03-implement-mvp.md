# Detail: Implementasi MVP datein — 2026-12-03

Rangkuman seluruh pengerjaan dari Fase 1 s.d. Fase 5 dalam satu sesi.

---

## Fase 1 — Scaffolding & Fondasi

- `package.json` dengan semua dependensi (Hono, Zod, React 19, Vite, Vitest, Wrangler, Tailwind v4).
- `tsconfig.json` / `tsconfig.web.json` / `tsconfig.worker.json` dengan path alias `@shared/*`.
- `vite.config.ts` (SPA build ke `dist/web`, Tailwind v4 plugin, proxy `/api`; code-splitting per tema berjalan via `React.lazy` di `registry.ts`).
- `wrangler.jsonc` (Workers + Static Assets + D1, `run_worker_first: true`).
- `migrations/0001_init.sql` — 3 tabel: `users`, `invites`, `responses` dengan FK, UNIQUE, INDEX.
- `src/shared/theme-contract.ts` — `InviteConfig`, `InviteStep`, `AnswersMap`, `THEME_IDS` tuple.
- `src/shared/schemas.ts` — `slugSchema`, `inviteConfigSchema`, `createInviteSchema`, `updateInviteSchema`, `submitResponseSchema`, `validateAnswersAgainstConfig`.

## Fase 2 — Backend API (Hono + Cloudflare Workers)

- `src/worker/env.ts` — interface `Env` dan `AppBindings` untuk Hono.
- `src/worker/lib/jwt.ts` — `signJwt` / `verifyJwt` (HS256, Web Crypto, base64url).
- `src/worker/lib/cookies.ts` — `parseCookies`, `makeSessionCookie`, `makeStateCookie`, clear helpers.
- `src/worker/lib/origin.ts` — `checkOrigin` (CSRF guard: tolak Origin asing).
- `src/worker/lib/config.ts` — `isRegistrationAllowed`, `getAppUrl`, `isHttpsUrl`.
- `src/worker/lib/id.ts` — `newId` (UUID v4), `newOAuthState`.
- `src/worker/repositories/users.ts` — CRUD user (findById, findByGoogleSub, create, update).
- `src/worker/repositories/invites.ts` — CRUD invite dengan isolasi `owner_id`.
- `src/worker/repositories/responses.ts` — create + list responses per invite+owner.
- `src/worker/middleware/auth.ts` — `requireAuth` middleware (JWT cookie → user lookup).
- `src/worker/routes/config.ts` — `GET /api/config`.
- `src/worker/routes/auth.ts` — `GET /api/auth/google`, `GET /api/auth/google/callback`, `POST /api/auth/logout`, `GET /api/auth/me`.
- `src/worker/routes/invites.ts` — CRUD `/api/invites` + `GET /:slug/responses` (semua dilindungi auth + CSRF).
- `src/worker/routes/public.ts` — `GET /api/public/invites/:slug`, `POST /api/public/invites/:slug/respond`.
- `src/worker/index.ts` — Hono app: routing + fallback ASSETS.

## Fase 3 — Tema Undangan

- `src/shared/theme-contract.ts` — `THEME_IDS` tuple: `playful-pastel`, `cozy-coffee`, `midnight-cinema`.
- `src/web/themes/playful-pastel/index.tsx` — tema pastel colorful.
- `src/web/themes/cozy-coffee/index.tsx` — tema hangat earthy.
- `src/web/themes/midnight-cinema/index.tsx` — tema gelap sinematik.
- `src/web/themes/registry.ts` — lazy import per tema (code-splitting) + metadata.

## Fase 4 — Frontend SPA (React 19 + Vite + Tailwind v4)

- `src/web/api.ts` — typed API client (fetch wrapper).
- `src/web/auth.tsx` — `AuthContext`, `useAuth`, auto-fetch `/api/auth/me`.
- `src/web/presets.ts` — preset konfigurasi invite untuk onboarding builder.
- `src/web/pages/HomePage.tsx` — landing page (unauthenticated).
- `src/web/pages/DashboardPage.tsx` — list invite, delete, toggle aktif.
- `src/web/pages/CreatePage.tsx` — builder invite baru dengan live preview tema.
- `src/web/pages/EditPage.tsx` — edit invite + preview + link share.
- `src/web/pages/PublicInvitePage.tsx` — halaman publik multi-step respond.
- `src/web/components/` — `InviteBuilder`, `InvitePreview`, `StepEditor`, `ProtectedRoute`, `ThemePreviewCard`.
- `src/web/main.tsx` — entry React, React Router v7 (5 rute).

## Fase 5 — Testing, Verifikasi, Changelog

- `tests/schemas.test.ts` — 49 test: `slugSchema`, `inviteConfigSchema`, `validateAnswersAgainstConfig`, `submitResponseSchema`. Bugfix: periksa `"Nama"` (kapital) bukan `"nama"`.
- `tests/mock-d1.ts` — in-memory D1 mock (MockDB + MockStmt) tanpa native deps.
- `tests/security-and-api.test.ts` — 32 test integrasi:
  - JWT: valid, expired, tampered, wrong secret, malformed.
  - `isRegistrationAllowed`: 6 kasus (undefined, false, 1, empty, true, " TRUE ").
  - `GET /api/config`: shape & no-secret-leak.
  - Auth 401: tanpa cookie, cookie invalid.
  - **IDOR**: User B → GET/PUT/DELETE/responses milik User A → semua 404.
  - **CSRF**: `POST /api/auth/logout` + `POST /api/invites` dengan Origin asing → 403.
  - **Public invite**: active → 200 (no id/owner_id); inactive/nonexistent → 404.
  - **Public respond**: valid → 201 + visible di owner; invalid option → 400; inactive → 404; non-JSON → 400.
  - **OAuth callback**: new user + REGISTERED_ALLOW=false → 302 registration_closed, no cookie, no DB entry; existing user + false → 302 /dashboard + cookie; new user + true → user created + cookie.
- `docs/ARCHITECTURE.md` — sinkronkan `run_worker_first: true` (dari `["/api/*"]`) sesuai `wrangler.jsonc` aktual.
- Semua verifikasi lulus: `npm test` (81/81), `npm run typecheck` (0 error), `npm run build` ✅, `wrangler d1 migrations apply --local` ✅.
