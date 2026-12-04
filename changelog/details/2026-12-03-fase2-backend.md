# Detail: Fase 2 — Implementasi Backend Cloudflare Worker

## File yang Dibuat

### env.ts
- Interface `Env` (DB, ASSETS, REGISTERED_ALLOW, APP_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, JWT_SECRET)
- Interface `AuthUser`, type `AppBindings`

### lib/
- `config.ts` — `isRegistrationAllowed` (fail-safe false), `getAppUrl`, `isHttpsUrl`
- `jwt.ts` — `signJwt` / `verifyJwt` HS256 murni via `crypto.subtle`, base64url encode/decode, constant-time verify
- `cookies.ts` — `parseCookies`, `makeSessionCookie`, `makeStateCookie`, `clearSessionCookie`, `clearStateCookie`
- `origin.ts` — `checkOrigin` validasi Origin header vs APP_URL untuk CSRF protection
- `id.ts` — `newId` via `crypto.randomUUID()`, `newOAuthState` hex 32 bytes

### repositories/
- `users.ts` — `findUserById`, `findUserByGoogleSub`, `findUserByEmail`, `createUser`, `updateUserProfile` (semua prepared statements)
- `invites.ts` — `listInvitesByOwner` (+ response_count subquery), `findInviteBySlugAndOwner`, `findPublicActiveInviteBySlug`, `findActiveInviteForRespond`, `createInvite`, `updateInviteBySlugAndOwner`, `deleteInviteBySlugAndOwner`
- `responses.ts` — `listResponsesByInviteAndOwner`, `createResponse`

### middleware/
- `auth.ts` — `requireAuth` middleware: parse cookie datein_session → verifyJwt → findUserById → c.set("user") atau 401

### routes/
- `config.ts` — `GET /api/config` → `{ registeredAllow: boolean }`
- `auth.ts` — `GET /api/auth/google` (redirect OAuth + state cookie), `GET /api/auth/google/callback` (validate state, token exchange, userinfo, REGISTERED_ALLOW gate), `POST /api/auth/logout` (Origin check + clear cookie), `GET /api/auth/me` (auth required)
- `invites.ts` — `GET /api/invites`, `POST /api/invites`, `GET /api/invites/:slug`, `PUT /api/invites/:slug`, `DELETE /api/invites/:slug`, `GET /api/invites/:slug/responses` (semua auth + Origin check untuk mutasi)
- `public.ts` — `GET /api/public/invites/:slug` (payload publik saja), `POST /api/public/invites/:slug/respond` (validate + server-side invite_id/owner_id)

### index.ts (diperbarui)
- Mount semua routes, `notFound` JSON untuk /api/*, `onError` global tanpa stack trace leak, fallback ASSETS

## Verifikasi
- `npm run typecheck` → **0 error** (tsconfig.json + tsconfig.web.json + tsconfig.worker.json)
