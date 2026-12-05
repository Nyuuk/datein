# Detail: API Key Authentication & AI Agent Skill — 2026-12-05

## Ringkasan
Implementasi full API Key authentication support dan AI Agent Skill endpoint yang di-serve langsung dari aplikasi datein.

## File Baru / Dimodifikasi

| File | Jenis | Keterangan |
| --- | --- | --- |
| `migrations/0002_api_keys.sql` | Baru | Tabel `api_keys` + 2 indeks (`idx_api_keys_user_id`, `idx_api_keys_key_hash`) |
| `src/worker/repositories/apiKeys.ts` | Baru | `createApiKey`, `listApiKeysByUser`, `countApiKeysByUser`, `findApiKeyWithUserByHash`, `touchApiKeyLastUsed`, `deleteApiKeyByIdAndOwner`, `generateApiKey` |
| `src/worker/env.ts` | Edit | Tambah `authType: "session" | "api_key"` ke Variables |
| `src/worker/middleware/auth.ts` | Edit | `requireAuth` mendukung Bearer/X-API-Key; `requireSessionAuth` untuk session-only endpoints |
| `src/worker/routes/keys.ts` | Baru | `GET /api/keys`, `POST /api/keys`, `DELETE /api/keys/:id` (session-only) |
| `src/worker/lib/skill.ts` | Baru | Generator `generateSkillMd(baseUrl)` dinamis dengan THEME_IDS |
| `src/worker/index.ts` | Edit | Mount `/api/keys`, `GET /skill.md`, `GET /SKILL.md` (redirect) |
| `src/web/lib/api.ts` | Edit | Tambah `ApiKeyEntry`, `ApiKeyCreated`, `api.listApiKeys`, `api.createApiKey`, `api.deleteApiKey` |
| `src/web/components/ApiKeysSection.tsx` | Baru | UI panel API Keys dengan list, create form, one-time token display, Skill URL & install prompt |
| `src/web/pages/DashboardPage.tsx` | Edit | Import dan render `<ApiKeysSection />` di bawah invite list |
| `tests/mock-d1.ts` | Edit | Tambah `ApiKeyRow`, `MockDB.apiKeys`, `MockDB.apiKeyHashIndex`, dan SQL handlers api_keys |
| `tests/api-keys-and-skill.test.ts` | Baru | 36 tests mencakup skill.md, CRUD key via session, session-only protection, CSRF, Bearer/X-API-Key auth, invalid key → 401, IDOR isolation |
| `docs/ARCHITECTURE.md` | Edit | Restrukturisasi: pindah 4b → 4.4, fix 192-bit entropy, ERD 4 tabel, folder structure, auth column tabel API |
| `docs/PRD.md` | Edit | Tambah FR-AUTH-07 (API key), endpoint /api/keys* & GET /skill.md di tabel API, update keputusan teknis 4 tabel |

## Keputusan Teknis

### Crypto
- Token format: `di_` + 48 hex chars (24 random bytes via `crypto.getRandomValues`)
- Hash: `crypto.subtle.digest("SHA-256", ...)` — Workers-compatible, < 1 ms CPU time
- Raw token hanya dikembalikan sekali saat creation; hanya `key_hash` yang disimpan di D1

### Auth Middleware
- `requireAuth` cek header `Authorization: Bearer` atau `X-API-Key` lebih dulu
- Jika ada API key header tapi invalid → `401` langsung (tidak fallback ke cookie)
- `last_used_at` diupdate via `ctx.waitUntil()` (fire-and-forget)
- `requireSessionAuth` wrap `requireAuth` dan return `403` jika `authType === "api_key"`

### CSRF
- `checkOrigin()` sudah return `true` saat tidak ada `Origin` header → curl API key requests lolos tanpa perubahan
- Endpoint mutasi `/api/invites*` skip `checkOrigin()` jika `authType === "api_key"` → browser-based API tools dengan `Origin` header tidak ditolak

### Skill Endpoint
- `GET /skill.md` → `text/markdown; charset=utf-8`, `Cache-Control: public, max-age=300`
- `GET /SKILL.md` → 301 redirect ke `/skill.md`
- Content dibangun dinamis dari `THEME_IDS` via `src/worker/lib/skill.ts`

## Code Review Fixes (2026-12-05)
- **Finding 1**: PRD.md disinkronkan: FR-AUTH-07, /api/keys*, GET /skill.md, 4 tabel
- **Finding 2**: CSRF Origin check di invites.ts skip untuk authType=api_key
- **Finding 3**: ApiKeysSection.tsx pakai deleteError state terpisah (tidak setError yang menyembunyikan list)
- **Finding 4**: ARCHITECTURE.md: 192-bit entropy fix, 4b→4.4 relokasi, ERD 4 tabel, folder structure update
- **Finding 5**: sha256Hex diekspor dari apiKeys.ts, auth.ts reuse; empty/whitespace Bearer/X-API-Key → 401; updatePromise.catch().waitUntil
- **Finding 6**: idx_api_keys_key_hash dihapus dari migrasi; skill.ts diperluas (responses fields, imageUrl, placeholder, freetext encoding); 6 kelompok test baru ditambah

## Test Results
- 176+ tests passed
- `npm run typecheck` → 0 errors
- `npm run build` → build sukses
