# Detail: Fase 1 — Scaffolding Proyek, Migrasi D1, & Shared Contracts

## File yang Dibuat

### Konfigurasi Proyek
- `package.json` — stack resmi: React 19, Vite, TS, Tailwind v4, React Router v7, Hono, Zod, lucide-react, canvas-confetti, wrangler
- `tsconfig.json` — base shared (src/shared saja, noEmit)
- `tsconfig.web.json` — extends base, lib DOM, jsx react-jsx (src/shared + src/web)
- `tsconfig.worker.json` — extends base, types @cloudflare/workers-types (src/shared + src/worker)
- `vite.config.ts` — build output dist/web, proxy /api ke :8787, Tailwind v4 plugin
- `wrangler.jsonc` — name datein, main src/worker/index.ts, assets binding ASSETS, run_worker_first true, D1 binding DB (datein-db), vars APP_URL & REGISTERED_ALLOW
- `.dev.vars.example` — template env lokal tanpa secret asli
- `.gitignore` — node_modules, dist, .wrangler, .dev.vars, .DS_Store, *.log
- `index.html` — mobile viewport, title datein, script /src/web/main.tsx

### Database
- `migrations/0001_init.sql` — 3 tabel (users, invites, responses) + 3 indeks wajib persis sesuai ARCHITECTURE.md

### Shared Modules
- `src/shared/theme-contract.ts` — THEME_IDS tuple, ThemeId, StepType, StepOption, InviteStep, InviteConfig, AnswersMap, ThemeComponentProps, ThemeMeta, ThemeDefinition (bebas runtime DOM)
- `src/shared/schemas.ts` — slugSchema, themeIdSchema, stepOptionSchema, inviteStepSchema, inviteConfigSchema, createInviteSchema, updateInviteSchema, answersMapSchema, submitResponseSchema, validateAnswersAgainstConfig()

### Stub Entrypoints
- `src/worker/index.ts` — Hono stub dengan GET /api/config dan fallback ASSETS
- `src/web/main.tsx` — React entrypoint stub

## Verifikasi
- `npm install` — 207 packages installed, 0 errors
- `npx wrangler d1 migrations apply datein-db --local` — 7 commands executed, 0001_init.sql ✅

## Catatan
- `run_worker_first` di wrangler 3.114.17 hanya mendukung boolean; digunakan `true` dengan fallback ASSETS di worker untuk routing yang sesuai arsitektur
