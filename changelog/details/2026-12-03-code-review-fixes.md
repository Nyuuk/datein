# Detail: Perbaikan 6 Temuan Code Review Independen — 2026-12-03

## Fix 1 [MEDIUM] — jwt.ts: malformed base64url signature → 401 bukan 500

Bungkus `base64urlDecode(sigB64)` dalam `try/catch` di `verifyJwt`. Jika `atob` lempar karena karakter tidak valid, return `null` → middleware mengembalikan 401.

## Fix 2 [MEDIUM] — cookies.ts: malformed percent-encoding → fallback, bukan URIError/500

Bungkus `decodeURIComponent(rawVal)` dalam `try/catch` di `parseCookies`. Jika gagal (misal `%E0%A4%A`), fallback ke raw string sehingga request tetap diproses dan mengembalikan 401, bukan 500.

## Fix 3 [MEDIUM] — invites.ts: UNIQUE constraint race → 409 SLUG_TAKEN bukan 500

Tangkap error `UNIQUE constraint` saat `createInvite(...)`. Pre-check `SELECT id FROM invites WHERE slug = ?` yang sudah ada mencegah kasus normal, tapi race condition TOCTOU bisa bypass; `try/catch` di lapisan insert memastikan 409 selalu terkembalikan.

## Fix 4 [LOW] — schemas.ts: text/datetime harus string, tolak array/number

Tambah validasi tipe di `validateStepAnswer` untuk `step.type === "text"` dan `step.type === "datetime"`: jika nilai bukan `string`, kembalikan pesan error.

## Fix 5 [LOW] — auth.ts: fallback findUserByEmail jika google_sub tidak ditemukan

Setelah `findUserByGoogleSub` return null, cek `findUserByEmail`. Jika ada user dengan email yang sama (akun lama), panggil `linkGoogleSub` (UPDATE google_sub + name + avatar_url) lalu lanjutkan login. Hindari 500 dari UNIQUE constraint email pada `createUser`. Tambah `linkGoogleSub` di `repositories/users.ts` dan handler mock-d1.

## Fix 6 [INFO] — changelog/details/2026-12-03-implement-mvp.md: deskripsi vite.config.ts dikoreksi

Semula: "SPA build, manual chunks per tema, alias `@shared`" → Aktual: "SPA build ke `dist/web`, Tailwind v4 plugin, proxy `/api`; code-splitting per tema via `React.lazy` di `registry.ts`". Tidak ada `manualChunks` atau alias `@shared` di `vite.config.ts`.

## Test Regresi Ditambahkan

- `tests/schemas.test.ts`: 4 test baru — `text` tolak array & number, `datetime` tolak array & number.
- `tests/security-and-api.test.ts`: 5 test baru — JWT malformed base64url sig → null + → 401; cookie `%E0%A4%A` tidak throw, fallback raw, campur cookie valid, → 401.
