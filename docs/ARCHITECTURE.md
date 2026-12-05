# Architecture & Deployment — datein

| Atribut | Detail |
| --- | --- |
| **Nama Produk** | datein |
| **Versi Dokumen** | 1.0 |
| **Target Stack** | Cloudflare Workers + Workers Static Assets + Cloudflare D1 (Free Tier) |
| **Dokumen Terkait** | [README](../README.md) · [PRD](./PRD.md) · [AGENTS.md](../AGENTS.md) · [Theme Skill](../.agents/skills/create-datein-theme/SKILL.md) |

---

## 1. Ringkasan Arsitektur

**datein** dirancang sebagai aplikasi web full-stack TypeScript dalam **satu unit deployment terintegrasi** di atas **Cloudflare Free Tier ($0, tanpa kartu kredit)**:

- **Frontend (Web SPA)** dibangun dengan **React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router v7**, di-build ke `./dist/web`, dan disajikan langsung melalui **Cloudflare Workers Static Assets** pada origin yang sama dengan API.
- **Backend API** berjalan di **Cloudflare Workers** (`src/worker/index.ts`) menggunakan **Hono** sebagai router ringan dan **Zod** untuk validasi request serta skema JSON undangan/respons.
- **Database** menggunakan **Cloudflare D1** (`datein-db`, binding `DB`) dengan pola **Document/JSON** di atas 4 tabel (`users`, `invites`, `responses`, `api_keys`) dan migrasi SQL terversi di folder `migrations/`.

```mermaid
flowchart LR
    U["Browser (Kreator / Penerima)"] -->|"HTTPS (Same Origin)"| CF["Cloudflare Edge"]
    CF -->|"/* (Static SPA & Lazy Theme Chunks)"| ASSETS["Cloudflare Workers Static Assets (./dist/web)"]
    CF -->|"/* (run_worker_first: true → Worker handles all, fallback to ASSETS)"| WORKER["Cloudflare Worker (src/worker/index.ts — Hono + Zod + JWT Auth)"]
    WORKER -->|"OAuth 2.0 Code Exchange"| GOOGLE["Google OAuth 2.0 / UserInfo API"]
    WORKER -->|"env.DB.prepare() / .bind()"| D1["Cloudflare D1 (datein-db — SQLite + JSON)"]
```

Karena frontend dan `/api/*` berada pada **origin yang sama**, aplikasi terbebas dari konfigurasi CORS lintas domain dan cookie sesi `HttpOnly; SameSite=Lax` bekerja secara native baik pada produksi maupun pengembangan lokal.

---

## 2. Komponen Stack Teknis

| Lapisan | Teknologi | Alasan Pemilihan |
| --- | --- | --- |
| **Compute / API** | **Cloudflare Workers** (`src/worker/index.ts`) | Cold start nyaris nol, global edge, 100.000 request API/hari di Free Tier, terpadu dengan Wrangler CLI dan binding `DB` / `ASSETS`. |
| **Static Hosting** | **Cloudflare Workers Static Assets** (`./dist/web`) | Menyajikan SPA React + chunk tema langsung dari edge dengan `not_found_handling: "single-page-application"` dan `run_worker_first: true`. Semua request masuk Worker terlebih dahulu; non-API routes di-fallback ke `ASSETS` via `app.notFound` di `src/worker/index.ts`. |
| **HTTP Router & Validasi** | **Hono** + **Zod** | Hono ringan dan native terhadap Web Standard Request/Response; Zod berbagi definisi tipe di `src/shared/` untuk validasi payload API dan `InviteConfig`. |
| **Database** | **Cloudflare D1** (`datein-db`, binding `DB`) | SQLite serverless dengan *strong consistency*, `UNIQUE` constraint, foreign keys, indeks cepat, fungsi JSON SQLite (`json_valid`, `json_extract`), dan kuota tulis 100k rows/hari di Free Tier. |
| **Frontend UI** | **React 19 + Vite + TypeScript + Tailwind CSS v4** | Ekosistem komponen cepat dengan *code-splitting* otomatis per tema dan styling modern via Tailwind CSS v4. |
| **Routing & Efek UI** | **React Router v7 + Lucide React + `canvas-confetti`** | Navigasi SPA deklaratif (`/`, `/dashboard`, `/create`, `/edit/:slug`, `/d/:slug`), ikon ringan konsisten, dan selebrasi visual pada halaman publik. |
| **Autentikasi** | **Google OAuth 2.0 + Web Crypto JWT (`HS256`)** | Zero password storage, waktu eksekusi kriptografi < 1 ms di `workerd`, dan sesi stateless ringan tanpa query sesi ke DB pada tiap request. |
| **CLI & Local Dev** | **Wrangler CLI** | Menjalankan Worker + Static Assets + D1 lokal (Miniflare) secara identik dengan produksi, serta mengelola migrasi SQL dan secrets. |

---

## 3. Konfigurasi Deployment (`wrangler.jsonc`) & Environment

### 3.1 Spesifikasi `wrangler.jsonc`

Deployment menggunakan pola satu berkas konfigurasi `wrangler.jsonc` untuk Worker, Static Assets, dan D1:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "datein",
  "main": "src/worker/index.ts",
  "compatibility_date": "2025-10-01",
  "assets": {
    "directory": "./dist/web",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": true
  },
  "vars": {
    "APP_URL": "https://datein.<subdomain>.workers.dev",
    "REGISTERED_ALLOW": "false"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "datein-db",
      "database_id": "<ISI_SETELAH_WRANGLER_D1_CREATE>",
      "migrations_dir": "migrations"
    }
  ]
}
```

**Catatan Konfigurasi Kritis:**
- `run_worker_first: true` berarti **semua** request (termasuk aset statis) masuk ke Worker terlebih dahulu. Hono menangani `/api/*`; non-API route di-proxy ke `ASSETS` melalui `app.notFound` di `src/worker/index.ts`. Ini memungkinkan fallback SPA bekerja tanpa terpisah dari worker routing.
- `not_found_handling: "single-page-application"` memastikan rute frontend seperti `/dashboard`, `/create`, `/edit/:slug`, dan `/d/:slug` yang dibuka langsung (*deep link* / refresh) tetap mengembalikan `index.html` untuk ditangani React Router v7.

### 3.2 Environment Variables & Secrets

| Nama Variabel | Jenis | Contoh / Default | Fungsi & Aturan |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Var / Secret | `12345-xxx.apps.googleusercontent.com` | Client ID OAuth 2.0 dari Google Cloud Console. |
| `GOOGLE_CLIENT_SECRET` | **Worker Secret** | *(via `wrangler secret put`)* | Client Secret OAuth 2.0 untuk penukaran authorization code. Tidak boleh di-commit. |
| `JWT_SECRET` | **Worker Secret** | *(hex 32+ byte via `wrangler secret put`)* | Kunci HMAC-SHA256 penandatanganan cookie sesi `datein_session`. Tidak boleh dicetak ke log. |
| `APP_URL` | Var | `https://datein.<subdomain>.workers.dev` (lokal: `http://localhost:8787`) | Origin kanonis aplikasi untuk menyusun `redirect_uri` OAuth (`${APP_URL}/api/auth/google/callback`) agar tidak bergantung pada header `Host` yang rawan manipulasi. |
| `REGISTERED_ALLOW` | Var | `"false"` (**fail-safe default**) | Mengontrol izin pendaftaran user baru (`"true"` = terbuka; selain `"true"` / kosong / tidak diset = tertutup). |

> **Perilaku Fail-Safe `REGISTERED_ALLOW`**: Helper `isRegistrationAllowed(env)` hanya mengembalikan `true` jika `env.REGISTERED_ALLOW?.trim().toLowerCase() === 'true'`. Apabila env belum dikonfigurasi, kosong, atau salah ketik, sistem secara otomatis mengunci pendaftaran baru (`false`) sehingga instance tidak pernah terbuka tanpa sengaja.

---

## 4. Autentikasi, OAuth Flow & Keamanan di Edge

### 4.1 Mengapa Google OAuth 2.0 + Stateless JWT (`HS256`), Bukan PBKDF2?

`datein` secara sadar **menghindari autentikasi email+password lokal berbasis PBKDF2** karena dua batasan teknis fundamental di **Cloudflare Workers Free Tier (`workerd`)**:

1. **Batas 10 ms CPU Time per Request**: Cloudflare Workers Free Tier membatasi waktu CPU murni maksimal **10 ms** per eksekusi request. Operasi *key derivation* PBKDF2 yang kuat membutuhkan beban CPU signifikan sehingga rawan menyentuh atau melampaui batas CPU time (`Error 1102: Worker exceeded CPU time limit`) saat digabung dengan validasi dan query D1.
2. **Batas Maksimum 100.000 Iterasi di `workerd`**: Runtime `workerd` membatasi parameter `iterations` pada `crypto.subtle.deriveBits` untuk PBKDF2 maksimal **100.000 iterasi** — berada di bawah rekomendasi OWASP modern (600.000 iterasi untuk PBKDF2-HMAC-SHA256).

Dengan **Google OAuth 2.0 (Authorization Code Flow)** + **Stateless JWT (`HS256` via `crypto.subtle`)**:
- Penandatanganan dan verifikasi HMAC-SHA256 memakan waktu **< 1 ms CPU time**.
- Tidak ada penyimpanan password hash di database, menghilangkan risiko kebocoran kredensial, *brute-force login*, serta kebutuhan layanan email untuk *forgot/reset password*.

### 4.2 Alur Google OAuth 2.0 & Gerbang `REGISTERED_ALLOW`

```mermaid
flowchart TD
    A["GET /api/auth/google"] --> B["Generate state (32-byte random hex)"]
    B --> C["Set cookie datein_oauth_state (HttpOnly, SameSite=Lax, Max-Age=600)"]
    C --> D["302 Redirect ke accounts.google.com/o/oauth2/v2/auth (scope: openid email profile)"]
    D --> E["GET /api/auth/google/callback?code=...&state=..."]
    E --> F{"state query == cookie datein_oauth_state?"}
    F -->|"Tidak"| G["Hapus state cookie & redirect ke /?authError=invalid_state"]
    F -->|"Ya"| H["POST oauth2.googleapis.com/token (tukar code dengan access_token)"]
    H --> I["GET www.googleapis.com/oauth2/v3/userinfo (sub, email, name, picture)"]
    I --> J["Query D1: SELECT * FROM users WHERE google_sub = ? OR email = ?"]
    J --> K{"User ditemukan?"}
    K -->|"Ya (User Lama)"| L["Update google_sub/name/avatar_url bila berubah"]
    K -->|"Tidak (User Baru)"| M{"isRegistrationAllowed(env) == true?"}
    M -->|"Tidak (Fail-Safe False)"| N["Tolak tanpa pengecualian -> Redirect 302 ke /?authError=registration_closed"]
    M -->|"Ya"| O["INSERT user baru ke tabel users"]
    L --> P["Sign JWT HS256 (sub=user.id, email, exp=7d) via crypto.subtle"]
    O --> P
    P --> Q["Set cookie datein_session (HttpOnly; Secure*; SameSite=Lax; Path=/) & hapus state cookie"]
    Q --> R["302 Redirect ke /dashboard"]
```

### 4.3 Manajemen Sesi & Isolasi Privasi Multi-User

1. **Cookie Sesi `datein_session`**:
   - Atribut: `HttpOnly; SameSite=Lax; Path=/; Max-Age=604800` (7 hari).
   - Atribut `Secure` diaktifkan secara dinamis saat `new URL(c.req.url).protocol === 'https:'` (aktif di produksi HTTPS, nonaktif di `http://localhost:8787`).
   - Payload JWT minimal: `{ sub: user.id, email: user.email, iat, exp }`.
2. **Middleware Autentikasi (`requireAuth`)**:
   - Memverifikasi signature HMAC-SHA256 dengan perbandingan *constant-time* (`crypto.subtle.verify`) dan memeriksa `exp`.
   - Menyuntikkan `currentUserId` ke Hono context (`c.set('userId', payload.sub)`). Bila tidak valid, langsung mengembalikan `401 Unauthorized`.
3. **Isolasi Multi-User Ketat (`owner_id` Scoping)**:
   - Setiap query pada repository untuk endpoint `/api/invites*` **wajib** menyertakan predikat `WHERE owner_id = ?` dengan *prepared statements* (`.bind(...)`).
   - Akses ke slug milik pengguna lain mengembalikan `404 Not Found` (bukan `403`) untuk mencegah enumerasi slug antar-pengguna.
4. **Sanitasi Ketat Endpoint Publik**:
   - `GET /api/public/invites/:slug` hanya melakukan `SELECT slug, theme, title, config_json, is_active FROM invites WHERE slug = ? AND is_active = 1`.
   - `owner_id`, `users.email`, `users.google_sub`, dan isi tabel `responses` tidak pernah diambil maupun dikirim ke respons publik.
   - `POST /api/public/invites/:slug/respond` mengambil `id` (`invite_id`), `slug`, dan `owner_id` langsung dari hasil query tabel `invites` di sisi server (tidak pernah memercayai field tersebut dari body klien).
5. **Proteksi Standar Web**:
   - Untuk endpoint mutasi terautentikasi (`POST`, `PUT`, `DELETE` pada `/api/invites*` dan `/api/auth/logout`), tambahkan verifikasi header `Origin` terhadap `APP_URL` sebagai lapisan pertahanan CSRF tambahan di atas `SameSite=Lax`.
   - Endpoint mutasi `/api/invites*` melewati pemeriksaan `Origin` apabila request diautentikasi via API key (`authType === "api_key"`), sehingga klien programatik dari berbagai domain tidak terkena penolakan CSRF palsu.

### 4.4 API Key Authentication (`migrations/0002_api_keys.sql`)

#### Skema Tabel `api_keys`

```sql
CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  last_used_at TEXT,
  created_at TEXT NOT NULL
);
```

#### Format Token

- Prefix: `di_` + 48 hex chars (**192-bit entropy** via `crypto.getRandomValues(new Uint8Array(24))`)
- Hashed via `crypto.subtle.digest("SHA-256", ...)` — Workers-compatible Web Crypto only, no PBKDF2
- Raw token returned ONCE at creation; only `key_hash` (SHA-256 hex) stored in D1
- `key_prefix` stores first 12 chars (non-secret) for display identification
- Helper `sha256Hex(input)` exported from `src/worker/repositories/apiKeys.ts` and reused in `src/worker/middleware/auth.ts`

#### Auth Flow

1. `requireAuth` checks `Authorization: Bearer <token>` (case-insensitive) or `X-API-Key: <token>` header first
2. If the header is present but token is empty/whitespace → `401` immediately (never falls back to session cookie)
3. If present and non-empty: SHA-256 hash → D1 lookup → `findApiKeyWithUserByHash()`; if invalid/unknown → `401` immediately (no cookie fallback)
4. `last_used_at` updated via `ctx.waitUntil(promise.catch(()=>{}))` (fire-and-forget) to avoid CPU overhead
5. If neither `Authorization: Bearer` nor `X-API-Key` header is present: falls through to existing cookie JWT auth
6. Context var `authType: "session" | "api_key"` set for downstream guard

#### Session-Only Protection

`/api/keys*` endpoints use `requireSessionAuth` middleware which wraps `requireAuth` and returns `403` if `authType === "api_key"`, preventing API key self-replication.

#### CSRF & Origin

Endpoint mutasi `/api/invites*` skip `checkOrigin()` when `authType === "api_key"`. `checkOrigin()` already returns `true` when no `Origin` header is present, so curl/programmatic requests without an `Origin` header pass cleanly regardless.

---

## 5. Desain Basis Data Cloudflare D1 (Pola Document/JSON)

### 5.1 Mengapa Cloudflare D1 (Document-Style JSON) Dipilih Dibanding Pure Workers KV?

Meskipun struktur konfigurasi undangan dan jawaban bersifat dokumen JSON, **`datein` memilih Cloudflare D1 (pola Document/JSON) daripada Pure Workers KV** karena kebutuhan multi-user yang ketat:

| Kriteria | Cloudflare D1 (Document-Style JSON) ✅ | Pure Workers KV ❌ |
| --- | --- | --- |
| **Konsistensi Data** | **Strong Consistency** (*read-after-write*). Setelah kreator membuat/mengedit undangan atau tamu mengirim jawaban, data langsung konsisten. | **Eventual Consistency** (propagasi global dapat memakan waktu hingga ~60 detik); rawan data basi saat edit cepat atau cek respons. |
| **Keunikan (`UNIQUE`)** | Menegakkan `UNIQUE` secara atomik pada `invites.slug`, `users.email`, dan `users.google_sub` di level SQLite tanpa *race condition*. | Tidak memiliki `UNIQUE` constraint maupun transaksi multi-key; dua user bisa saling menimpa `slug` yang sama secara bersamaan. |
| **Kuota Writes Free Tier** | **100.000 rows written / hari** — sangat longgar untuk login, CRUD undangan, dan submit respons banyak pengguna. | Hanya **1.000 writes / hari** — sangat cepat habis pada aplikasi multi-user aktif. |
| **Relasi & Query per Owner** | Mendukung `FOREIGN KEY ... ON DELETE CASCADE` dan indeks B-Tree (`owner_id`, `invite_id`) untuk daftar undangan & respons yang presisi dan hemat *rows read*. | Hanya berbasis key-value/prefix listing (mahal, sulit diurutkan berdasarkan `updated_at DESC` / `submitted_at DESC`, tidak ada cascade delete). |
| **Fleksibilitas JSON** | Tetap sefleksibel document store lewat `config_json` & `answers_json`, ditambah fungsi native SQLite **`json_valid(...)`** dan **`json_extract(...)`** untuk validasi dan analitik masa depan. | Menyimpan string/JSON mentah tanpa validasi skema atau kemampuan query sebagian field di sisi storage. |

### 5.2 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ invites : "owns"
    users ||--o{ responses : "receives"
    users ||--o{ api_keys : "owns (ON DELETE CASCADE)"
    invites ||--o{ responses : "collects (ON DELETE CASCADE)"

    users {
        text id PK
        text google_sub UK
        text email UK
        text name
        text avatar_url
        text created_at
    }

    invites {
        text id PK
        text slug UK
        text owner_id FK
        text theme
        text title
        text config_json
        integer is_active
        text created_at
        text updated_at
    }

    responses {
        text id PK
        text invite_id FK
        text slug
        text owner_id FK
        text respondent_name
        text answers_json
        text submitted_at
    }

    api_keys {
        text id PK
        text user_id FK
        text name
        text key_prefix
        text key_hash UK
        text last_used_at
        text created_at
    }
```

### 5.3 Skema Migrasi SQL Awal (`migrations/0001_init.sql`)

Skema D1 dirancang tipis hanya dengan **3 tabel** dan **tanpa kolom kaku** seperti daerah, aktivitas, atau makanan:

```sql
-- 0001_init.sql — Skema Awal datein (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id),
  theme TEXT NOT NULL,
  title TEXT NOT NULL,
  config_json TEXT NOT NULL CHECK (json_valid(config_json)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS responses (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id),
  respondent_name TEXT,
  answers_json TEXT NOT NULL CHECK (json_valid(answers_json)),
  submitted_at TEXT NOT NULL
);

-- Indeks wajib untuk isolasi multi-user & hemat D1 rows read
CREATE INDEX IF NOT EXISTS idx_invites_owner_id
  ON invites (owner_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_responses_invite_id
  ON responses (invite_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_responses_owner_id
  ON responses (owner_id, submitted_at DESC);
```

**Konvensi Tipe Data D1:**
- `id`: UUIDv7 / `crypto.randomUUID()` berformat `TEXT` untuk mencegah enumerasi ID berurutan.
- `created_at`, `updated_at`, `submitted_at`: UTC ISO-8601 (`YYYY-MM-DDTHH:MM:SS.SSSZ`) sehingga dapat diurutkan secara leksikografis menggunakan indeks.
- `is_active`: `INTEGER` (`0` = nonaktif, `1` = aktif).
- `config_json` & `answers_json`: string JSON valid (`CHECK (json_valid(...))`) yang juga divalidasi ketat dengan skema Zod sebelum ditulis ke D1.

---

## 6. Kontrak REST API (`/api/*`)

Seluruh endpoint API di-mount pada `src/worker/index.ts` di bawah prefix `/api`. Format error konsisten: `{ error: { code: string, message: string, details?: unknown } }`.

| Method & Path | Auth | Request / Query | Response Sukses | Aturan & Error Utama |
| --- | --- | --- | --- | --- |
| `GET /api/config` | Publik | — | `200` `{ registeredAllow: boolean }` | Membaca `env.REGISTERED_ALLOW` (fail-safe `false`). |
| `GET /api/auth/google` | Publik | — | `302` Redirect ke Google OAuth | Set cookie `datein_oauth_state` (`HttpOnly; SameSite=Lax`). |
| `GET /api/auth/google/callback` | Publik | `?code=...&state=...` | `302` Redirect ke `/dashboard` + set cookie `datein_session` | User baru saat `REGISTERED_ALLOW != "true"` di-redirect ke `/?authError=registration_closed`. |
| `POST /api/auth/logout` | Publik/Auth | — | `200` `{ ok: true }` | Menghapus cookie `datein_session` (`Max-Age=0`). |
| `GET /api/auth/me` | Session atau API Key | Cookie `datein_session` atau `Authorization: Bearer`/`X-API-Key` | `200` `{ user: { id, email, name, avatarUrl, createdAt } }` | `401` bila header/cookie absen, kosong, atau tidak valid. |
| `GET /api/invites` | Session atau API Key | — | `200` `{ invites: InviteSummary[] }` | Filter `WHERE owner_id = ?`, menyertakan agregasi `responseCount`, urut `updated_at DESC`. |
| `POST /api/invites` | Session atau API Key | `{ slug, title, theme, config, isActive? }` | `201` `{ invite: InviteDetail }` | Validasi Zod `InviteConfig`, tema valid, slug unik (`409 SLUG_TAKEN`, `400 VALIDATION_ERROR`). `Origin` check dilewati bila `authType=api_key`. |
| `GET /api/invites/:slug` | Session atau API Key | Param `slug` | `200` `{ invite: InviteDetail }` | Filter `WHERE slug = ? AND owner_id = ?`; jika bukan milik sendiri -> `404`. |
| `PUT /api/invites/:slug` | Session atau API Key | `{ title, theme, config, isActive }` | `200` `{ invite: InviteDetail }` | Filter `WHERE slug = ? AND owner_id = ?`; validasi Zod & tema valid; bukan milik sendiri -> `404`. |
| `DELETE /api/invites/:slug` | Session atau API Key | Param `slug` | `200` `{ ok: true }` | Filter `WHERE slug = ? AND owner_id = ?`; `ON DELETE CASCADE` hapus responses terkait; bukan milik sendiri -> `404`. |
| `GET /api/invites/:slug/responses` | Session atau API Key | Param `slug` | `200` `{ invite: { slug, title, config }, responses: InviteResponse[] }` | Pastikan invite milik `owner_id`, lalu ambil respons memakai `idx_responses_invite_id` (`ORDER BY submitted_at DESC`). |
| `GET /api/public/invites/:slug` | Publik | Param `slug` | `200` `{ invite: { slug, title, theme, config, isActive } }` | Hanya jika `is_active = 1` (jika tidak ada / nonaktif -> `404`). **Tanpa** `owner_id`, email, atau respons. |
| `POST /api/public/invites/:slug/respond` | Publik | `{ respondentName?, answers: AnswersMap }` | `201` `{ id, submittedAt }` | Cek invite aktif (`404` jika nonaktif/tidak ada), validasi `answers` terhadap `config.steps` (`400`), isi `invite_id` & `owner_id` dari server. |
| `GET /api/keys` | Session-only | Cookie `datein_session` | `200` `{ keys: ApiKeyEntry[] }` | Daftar API key milik user (tanpa `keyHash`). Ditolak dengan `403` jika autentikasi via API key. |
| `POST /api/keys` | Session-only | `{ name: string }` + `Origin` check | `201` `{ apiKey: { id, name, keyPrefix, createdAt }, key: rawKey }` | Raw key hanya dikembalikan sekali. Maks 20 key per user. |
| `DELETE /api/keys/:id` | Session-only | Param `id` + `Origin` check | `200` `{ ok: true }` | Filter `WHERE id = ? AND user_id = ?`; `404` jika tidak ditemukan/bukan milik sendiri. |
| `GET /skill.md` | Publik | — | `200` `text/markdown` | Skill SKILL.md untuk AI agent dengan instruksi instalasi, curl examples, dan schema reference. `Cache-Control: public, max-age=300`. |

---

## 7. Arsitektur Theme Engine Modular

### 7.1 Pemisahan 3 Lapisan

```mermaid
flowchart TB
    subgraph L1["Lapisan 1 — Core Engine (Data-Agnostic & Theme-Agnostic)"]
        CE1["src/shared/theme-contract.ts (Kontrak Tipe & Validasi Zod)"]
        CE2["src/worker/ (REST API, OAuth/JWT, D1 Repositories)"]
        CE3["src/web/pages/PublicInvitePage.tsx & Builder (Orkestrasi State & Submit)"]
    end

    subgraph L2["Lapisan 2 — Theme Library (Presentational & Lazy-Loaded)"]
        TR["src/web/themes/registry.ts (Registry & Lazy Loader)"]
        T1["playful-pastel · sticker/heart animation + confetti"]
        T2["cozy-coffee · steam/receipt transitions + confetti"]
        T3["midnight-cinema · popcorn mascot/spotlight + confetti"]
        T4["pixel-arcade · pixel mascot hops + confetti"]
        T5["plushie-cloud · plush mascot/squish + confetti"]
        T6["pocket-pet · interactive Mochi/Boba + pet animations + confetti"]
    end

    subgraph L3["Lapisan 3 — Date Config JSON (Per Undangan di D1)"]
        DC["invites.config_json (InviteConfig: opener, steps[], ticket)"]
        AN["responses.answers_json (AnswersMap: stepId -> value)"]
    end

    DC -->|"Diambil via API"| CE3
    CE1 -->|"Menjamin kompatibilitas"| TR
    CE3 -->|"Resolve by invite.theme"| TR
    TR --> T1
    TR --> T2
    TR --> T3
    TR --> T4
    TR --> T5
    TR --> T6
    T1 & T2 & T3 & T4 & T5 & T6 -->|"onChangeAnswer & onSubmit()"| CE3
    CE3 -->|"POST /api/public/invites/:slug/respond"| CE2
    CE2 -->|"Simpan JSON"| AN
```

1. **Core Engine**: Mengurus seluruh logika autentikasi, penyimpanan D1, validasi skema, routing, pemanggilan API, dan state pengiriman jawaban. Core Engine tidak pernah berisi kode CSS atau layout spesifik tema.
2. **Theme Library**: Koleksi modul UI murni di `src/web/themes/<theme-id>/` yang di-register pada `src/web/themes/registry.ts`, didukung modul shared `src/web/themes/_safe-html.tsx` (`renderSafeHtml`, `extractLinksFromSafeHtml` dengan opsi `{ tone: "dark" }` untuk tema gelap) dan `src/web/themes/_utils.ts` (validasi, encoding jawaban `single` free-text, formatting rekap, confetti). Setiap tema bertanggung jawab penuh atas estetika, palet warna, tipografi, transisi, interaksi step, dan selebrasi confetti.
3. **Date Config JSON**: Dokumen `InviteConfig` murni yang disimpan di `invites.config_json`. Karena tema hanya membaca `InviteConfig` dan mengembalikan `AnswersMap`, kreator bebas mengganti tema kapan saja tanpa migrasi data.

### 7.2 Kontrak Tipe Lengkap (`src/shared/theme-contract.ts`)

Kontrak berikut merupakan sumber kebenaran tunggal yang juga dirujuk oleh [`.agents/skills/create-datein-theme/SKILL.md`](../.agents/skills/create-datein-theme/SKILL.md). Semua tema bersifat *controlled* oleh Core Engine (`answers`, `respondentName`, `onChangeAnswer`, `onChangeRespondentName`, `onSubmit`) sehingga tema tidak perlu memanggil `fetch` maupun mengelola API sendiri:

```ts
import type { ComponentType } from "react";

export type StepType = "single" | "multi" | "text" | "datetime" | "rating";

export interface StepOption {
  id: string;
  label: string;
  emoji?: string;
  description?: string;
  imageUrl?: string;
  allowFreeText?: boolean;       // Khusus step 'single': izinkan isian teks bebas saat opsi dipilih
  freeTextPlaceholder?: string;  // Placeholder opsional untuk input teks bebas
}

export const FREE_TEXT_ANSWER_PREFIX = "__datein_freetext__:";

export interface ParsedSingleAnswer {
  optionId: string;
  freeText: string;
  isFreeText: boolean;
}

export function encodeSingleFreeTextAnswer(optionId: string, freeText: string): string;
export function parseSingleAnswer(val: unknown): ParsedSingleAnswer | null;

export interface InviteStep {
  id: string;
  type: StepType;
  label: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  options?: StepOption[]; // Digunakan oleh tipe 'single' & 'multi'
  min?: number;           // Batas minimum pilihan ('multi') atau skala awal ('rating')
  max?: number;           // Batas maksimum pilihan ('multi') atau skala akhir ('rating', default 5)
}

export interface InviteConfig {
  openerTitle: string;
  openerMessage: string;
  openerEmoji?: string;
  yesLabel?: string;
  noLabel?: string;
  playfulNoButton?: boolean;
  askRespondentName?: boolean;
  ticketTitle?: string;
  ticketFooter?: string;
  steps: InviteStep[];
  customMeta?: Record<string, unknown>;
}

export type AnswersMap = Record<string, string | string[] | number>;

export interface ThemeComponentProps {
  slug: string;
  title: string;
  config: InviteConfig;
  answers: AnswersMap;
  respondentName: string;
  onChangeAnswer: (stepId: string, value: string | string[] | number) => void;
  onChangeRespondentName: (name: string) => void;
  onSubmit: () => Promise<void>;
  isSubmitting: boolean;
  isSubmitted: boolean;
  submitError: string | null;
  isPreview?: boolean;
}

export interface ThemeMeta {
  id: string;
  name: string;
  tagline: string;
  description: string;
  moodTags: string[];
  previewColors: [string, string, string];
  supportsPlayfulNo: boolean;
}

export interface ThemeDefinition {
  meta: ThemeMeta;
  Component: ComponentType<ThemeComponentProps>;
}
```

> **Catatan Pemisahan Runtime Shared**: Karena `src/shared/theme-contract.ts` juga diimpor oleh Worker (validasi ID tema & skema Zod `InviteConfig`), seluruh tipe data murni (`StepType`, `StepOption`, `InviteStep`, `InviteConfig`, `AnswersMap`, `ThemeMeta`) serta helper encoding/decoding free-text (`encodeSingleFreeTextAnswer`, `parseSingleAnswer`) bebas dependensi DOM/React runtime (hanya `import type { ComponentType } from "react"` yang terhapus saat kompilasi).

#### Kontrak Pilihan Tunggal dengan Free Text (`allowFreeText`)
- **Konfigurasi**: Pada `InviteStep` bertipe `"single"`, `StepOption` mendukung `allowFreeText?: boolean` dan `freeTextPlaceholder?: string` (skema Zod `inviteStepSchema` di `src/shared/schemas.ts` menolak `allowFreeText` pada tipe step selain `"single"`).
- **Encoding kompatibel `AnswersMap`**: Untuk menjaga `AnswersMap` tetap bertipe `Record<string, string | string[] | number>` tanpa mengubah struktur JSON atau skema D1, pilihan tunggal dengan free text disandi menggunakan `encodeSingleFreeTextAnswer(optionId, freeText)` menjadi string berprefiks `__datein_freetext__:["<optionId>","<freeText>"]` dan diurai kembali dengan `parseSingleAnswer(val)`.
- **Validasi Client & Server**: Saat opsi dengan `allowFreeText: true` dipilih, teks bebas wajib tidak kosong (`trim().length > 0`) baik di validasi client (`getStepValidationError` di `src/web/themes/_utils.ts`) maupun validasi server (`validateAnswersAgainstConfig` di `src/shared/schemas.ts`), meskipun `step.required` tidak aktif (jika pengguna memilih opsi tersebut, isiannya tidak boleh kosong). Opsi biasa tanpa `allowFreeText` tidak boleh mengirim payload berprefiks free-text.
- **Tampilan Rekap & Tiket**: `formatAnswerDisplay` (`src/web/themes/_utils.ts`) dipakai bersama oleh seluruh tema (layar tiket) dan `ResponsesModal.tsx` (rekap dashboard pemilik) untuk memformat jawaban menjadi `<Emoji + Label Opsi>: <teks bebas>` (atau fallback aman bila opsi/step sudah berubah).

### 7.3 Registry & Lazy Loading (`src/web/themes/registry.ts`)

- `src/web/themes/registry.ts` memetakan setiap `themeId` ke metadata statis (`ThemeMeta`) untuk kartu pemilih tema di builder **dan** *dynamic import* (`React.lazy(() => import('./playful-pastel'))`) untuk komponen UI-nya.
- Dengan *code-splitting* Vite, penerima yang membuka `/d/kopi-sore` bertema `cozy-coffee` hanya mengunduh JS/CSS milik `cozy-coffee`, bukan seluruh tema di aplikasi.
- Apabila sebuah undangan lama merujuk ID tema yang tidak ditemukan di registry, loader menyediakan *fallback* aman ke tema default (`playful-pastel`).

### 7.4 Enam Tema Aktif

| Theme ID | Nama Tampilan | Suasana (*Mood*) & Karakteristik Visual | Cocok Untuk |
| --- | --- | --- | --- |
| `playful-pastel` | **Playful Pastel** | Keepsake pastel ceria, sticker dan maskot/aksen hati bergerak; confetti saat konfirmasi. | Ajakan kasual dan akhir pekan seru. |
| `cozy-coffee` | **Cozy Coffee** | Struk kafe editorial, uap kopi, transisi struk dan stempel; confetti saat sukses. | *Coffee date*, ngobrol sore, *brunch*. |
| `midnight-cinema` | **Midnight Cinema** | Tiket sinema gelap, spotlight, maskot popcorn melompat dan reel/twinkle; confetti saat sukses. | *Movie night* dan kencan malam. |
| `pixel-arcade` | **Pixel Arcade** | Pixel art dengan maskot/elemen melompat dan mengambang ala arcade; confetti saat sukses. | Kencan retro dan pasangan gamer. |
| `plushie-cloud` | **Plushie Cloud** | Maskot plushie dengan squish, telinga bergerak, kedip dan efek pop; confetti saat sukses. | Ajakan manis dan playful. |
| `pocket-pet` | **Pocket Pet** | Pilihan Mochi si kucing atau Boba si shiba, interaksi pet, ekspresi dan lompatan saat disentuh; confetti di tiket. | Ajakan interaktif bernuansa hewan peliharaan. |

Animasi tiap tema memberi umpan balik atau karakter yang spesifik, bukan gerak dekoratif tanpa tujuan. Semua gerak non-esensial dan confetti tunduk pada `prefers-reduced-motion`.

### 7.5 Shared Safe HTML & Utilitas Tema (`_safe-html.tsx` & `_utils.ts`)

Seluruh 6 tema aktif dan tema mendatang memakai dua modul utilitas bersama di `src/web/themes/`:
1. **`src/web/themes/_safe-html.tsx` (Global Safe HTML Renderer & Link Extractor)**:
   - **`renderSafeHtml(html, options?)`**: Mem-parse HTML ringan dengan daftar tag *allowlist* (`b`, `strong`, `i`, `em`, `u`, `s`, `small`, `code`, `mark`, `br`, `p`, `ul`, `ol`, `li`, `span`, `a` khusus protokol `http:`/`https:`), membuang `<script>`/`<style>` dan protokol berbahaya tanpa `dangerouslySetInnerHTML`, serta mengonversi URL polos menjadi tautan aman (`target="_blank" rel="noopener noreferrer"`, dengan label `"Lihat di Google Maps"` untuk tautan Google Maps). Dipakai untuk `config.openerMessage`, `step.description`, dan `config.ticketFooter`.
   - **`extractLinksFromSafeHtml(html, options?)`**: Memisahkan tautan dari isi deskripsi menjadi `{ nodesWithoutLinks, hasBodyContent, links }` (serta mengonversi tag blok menjadi `<span>` saat dirender di dalam `<button>`). Wajib dipakai untuk `option.description` pada step `single` dan `multi` sehingga daftar `links` dirender sebagai `<a>` **di luar `<button>`** dan bebas dari *nested interactive elements*.
   - **Dukungan Tema Gelap**: Menerima `SafeHtmlOptions` dengan opsi `{ tone: "dark" }` (dipakai misalnya di `midnight-cinema`) untuk menyesuaikan kontras warna `<a>`, `<code>`, dan `<mark>` terhadap latar gelap.
2. **`src/web/themes/_utils.ts`**: Mengekspor ulang `encodeSingleFreeTextAnswer` dan `parseSingleAnswer`, serta menyediakan `isStepAnswered`, `getStepValidationError`, `formatAnswerDisplay`, `fireConfetti`, `countAnsweredSteps`, dan `getProgressPercent` secara seragam.

### 7.6 Workflow Penambahan Tema Baru

Penambahan tema baru di masa depan mengikuti aturan kontrak di [AGENTS.md](../AGENTS.md) dan panduan *Zero-Explore* di [`.agents/skills/create-datein-theme/SKILL.md`](../.agents/skills/create-datein-theme/SKILL.md):
1. Buat folder & file tema mandiri di `src/web/themes/<theme-id>/index.tsx` (`kebab-case`) yang mengekspor `meta: ThemeMeta` dan komponen `ThemeComponentProps`, mendukung semua 5 `StepType` (termasuk `allowFreeText` pada opsi `single`), menggunakan `_safe-html.tsx` (`renderSafeHtml` & `extractLinksFromSafeHtml`) serta `_utils.ts`, mendukung `playfulNoButton` (bila didukung), layar tiket/konfirmasi (`isSubmitted`), serta mode `isPreview`.
2. Daftarkan `<theme-id>` di `THEME_IDS` (`src/shared/theme-contract.ts`) dan metadata + `React.lazy` entry di `src/web/themes/registry.ts` **tanpa mengubah ID tema lama**.
3. Jalankan `npm run typecheck`, verifikasi tampilan mode preview & viewport mobile 375px, lalu catat 1 baris di `CHANGELOG.md` (wajib ≤ 200 baris) — tanpa menyentuh migrasi D1 maupun kode Worker.

---

## 8. Pertimbangan Cloudflare Free Tier & Strategi Hemat Kuota

### 8.1 Batas Acuan Cloudflare Free Tier (Workers + Static Assets + D1)

| Layanan | Batas Free Tier | Implikasi Desain di `datein` |
| --- | --- | --- |
| **Workers Static Assets** | Fallback SPA via Worker | Seluruh bundle SPA React (`./dist/web`), CSS Tailwind, dan chunk tema disajikan melalui binding `ASSETS`; Worker menerima semua request (`run_worker_first: true`) dan mem-proxy non-API ke `ASSETS` via `app.notFound`. |
| **Workers Requests (API)** | 100.000 request / hari | Sangat longgar untuk skala personal hingga komunitas kecil/menengah. |
| **Workers CPU Time** | 10 ms CPU time / request | Autentikasi memakai Google OAuth + JWT `HS256` (< 1 ms CPU), tanpa PBKDF2 atau pemrosesan gambar di Worker. |
| **D1 Rows Read** | 5.000.000 rows read / hari | Dijaga ketat dengan indeks komposit (`idx_invites_owner_id`, `idx_responses_invite_id`, `idx_responses_owner_id`) agar tidak terjadi *full table scan*. |
| **D1 Rows Written** | 100.000 rows written / hari | 100× lebih besar dari Workers KV Free Tier (1.000/hari); sangat aman untuk pembuatan undangan dan respons multi-user. |
| **D1 Storage** | 5 GB total storage | Payload teks JSON berukuran beberapa KB per undangan/respons memungkinkan ratusan ribu dokumen tersimpan nyaman. |

### 8.2 Strategi Konkret Hemat Kuota

1. **Routing Edge via Worker (`run_worker_first: true`)**: Semua request masuk Worker; Hono routing memisahkan `/api/*` dari aset statis yang di-proxy ke `ASSETS`. Pola ini menjaga fallback SPA tetap bekerja (`not_found_handling: "single-page-application"`).
2. **Tiga Indeks D1 Wajib**:
   - `idx_invites_owner_id (owner_id, updated_at DESC)` — melayani `GET /api/invites` tanpa *table scan*.
   - `idx_responses_invite_id (invite_id, submitted_at DESC)` — melayani `GET /api/invites/:slug/responses` dan perhitungan jumlah respons per undangan.
   - `idx_responses_owner_id (owner_id, submitted_at DESC)` — mendukung agregasi/audit respons lintas undangan per pemilik secara efisien.
3. **Stateless Session Tanpa Query DB**: Validasi autentikasi pada tiap request cukup memverifikasi signature JWT `HS256` di memori Worker (0 *rows read* D1 untuk cek sesi, kecuali `/api/auth/me` bila mengambil profil segar).
4. **Pembatasan Ukuran JSON di Zod**: Batasi ukuran `config_json` (misal <= 64 KB, maks 20 step) dan `answers_json` (misal <= 32 KB) untuk mencegah pembengkakan storage D1 dan beban parsing JSON di batas 10 ms CPU time.
5. **Lazy-Load Tema di Frontend**: Setiap tema dimuat dinamis lewat `React.lazy` sehingga *First Contentful Paint* halaman publik `/d/:slug` tetap cepat di jaringan seluler.

---

## 9. Rencana Struktur Folder Repo

Struktur folder menyelaraskan pola monorepo full-stack ringan Cloudflare Workers + Static Assets + D1:

```text
datein/
├── AGENTS.md                              # Aturan kerja wajib untuk AI agent & developer
├── CHANGELOG.md                           # Ringkasan log perubahan (1 baris/entri, maks 200 baris)
├── README.md                              # Ringkasan produk & indeks dokumentasi
├── package.json                           # Script dev, typecheck, build, db:migrate, deploy
├── wrangler.jsonc                         # Konfigurasi Cloudflare Worker, Static Assets, vars, & D1 binding
├── .dev.vars.example                      # Template env lokal (GOOGLE_CLIENT_ID, SECRET, JWT_SECRET, APP_URL, REGISTERED_ALLOW)
├── .agents/
│   └── skills/
│       └── create-datein-theme/
│           └── SKILL.md                   # Panduan & checklist pembuatan tema baru sesuai kontrak
├── changelog/
│   ├── details/                           # Rincian perubahan bila melebihi 1 baris di CHANGELOG.md
│   └── archived/                          # Arsip CHANGELOG lama saat mendekati batas 200 baris
├── docs/
│   ├── PRD.md                             # Product Requirements Document & Business Rules
│   └── ARCHITECTURE.md                    # Dokumen arsitektur, kontrak API/Tema, & deployment ini
├── migrations/
│   ├── 0001_init.sql                      # Migrasi SQL awal D1 (users, invites, responses + 3 indeks)
│   └── 0002_api_keys.sql                  # Migrasi tabel api_keys + indeks idx_api_keys_user_id
└── src/
    ├── shared/
    │   ├── theme-contract.ts              # Kontrak TypeScript Theme Engine & konstanta THEME_IDS
    │   └── schemas.ts                     # Skema Zod bersama (InviteConfig, AnswersMap, slug, payload API)
    ├── worker/                            # Backend Cloudflare Worker (Hono)
    │   ├── index.ts                       # Entrypoint Hono app (/api/*) & fallback ASSETS
    │   ├── env.ts                         # Tipe Bindings (DB, ASSETS, GOOGLE_*, JWT_SECRET, APP_URL, REGISTERED_ALLOW)
    │   ├── lib/
    │   │   ├── jwt.ts                     # Sign & verify HS256 via Web Crypto API (crypto.subtle)
    │   │   ├── cookies.ts                 # Helper cookie datein_session & datein_oauth_state
    │   │   ├── config.ts                  # Parser fail-safe isRegistrationAllowed(env)
    │   │   └── skill.ts                   # Generator SKILL.md dinamis dengan THEME_IDS
    │   ├── middleware/
    │   │   └── auth.ts                    # requireAuth (session+API key) & requireSessionAuth
    │   ├── routes/
    │   │   ├── config.ts                  # GET /api/config
    │   │   ├── auth.ts                    # /api/auth/google, callback, logout, me
    │   │   ├── invites.ts                 # CRUD /api/invites & /api/invites/:slug/responses
    │   │   ├── public.ts                  # /api/public/invites/:slug & /respond
    │   │   └── keys.ts                    # GET/POST/DELETE /api/keys (session-only)
    │   └── repositories/
    │       ├── users.ts                   # Query tabel users
    │       ├── invites.ts                 # Query tabel invites (owner_id scoped & public projection)
    │       ├── responses.ts               # Query tabel responses (invite_id & owner_id scoped)
    │       └── apiKeys.ts                 # Query tabel api_keys + sha256Hex helper
    └── web/                               # Frontend SPA (React 19 + Vite + Tailwind CSS v4 + React Router v7)
        ├── main.tsx                       # Entrypoint React & BrowserRouter
        ├── App.tsx                        # Definisi rute /, /dashboard, /create, /edit/:slug, /d/:slug
        ├── lib/
        │   └── api.ts                     # Typed fetch client untuk /api/*
        ├── components/                    # UI kit builder, step editor, preview frame, auth guard, ApiKeysSection
        ├── pages/
        │   ├── LandingPage.tsx            # /
        │   ├── DashboardPage.tsx          # /dashboard
        │   ├── CreateInvitePage.tsx       # /create
        │   ├── EditInvitePage.tsx         # /edit/:slug
        │   └── PublicInvitePage.tsx       # /d/:slug
        └── themes/
            ├── registry.ts                # Metadata tema & React.lazy loader
            ├── _safe-html.tsx             # Allowlisted safe HTML renderer & link extractor (light/dark)
            ├── _utils.ts                  # Validasi step, free-text codec, format jawaban, confetti
            ├── playful-pastel/            # Keepsake, sticker/maskot, confetti
            ├── cozy-coffee/               # Struk, uap/stempel, confetti
            ├── midnight-cinema/           # Tiket, spotlight/popcorn, confetti
            ├── pixel-arcade/              # Pixel mascot motion, confetti
            ├── plushie-cloud/              # Plushie squish/gesture, confetti
            └── pocket-pet/                 # Mochi/Boba pet interaction, confetti
```

---

## 10. Alur Pengembangan Lokal & Deployment

### 10.1 Persiapan Awal (Sekali)

```bash
# 1. Login ke akun Cloudflare via Wrangler
npx wrangler login

# 2. Buat database D1 baru (salin database_id ke wrangler.jsonc)
npx wrangler d1 create datein-db

# 3. Set Worker secrets untuk production (jangan simpan di wrangler.jsonc)
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" | npx wrangler secret put JWT_SECRET
```

Pastikan pada `wrangler.jsonc` (blok `"vars"`) atau Cloudflare Dashboard (Workers & Pages → `datein` → Settings → Variables and Secrets):
- `APP_URL` sudah diisi dengan origin produksi aktual (misal `https://datein.<subdomain>.workers.dev` atau custom domain tanpa trailing slash) agar OAuth `redirect_uri` dan verifikasi CSRF header `Origin` tidak pernah `undefined`.

Pastikan pada **Google Cloud Console (OAuth 2.0 Client ID)**:
- Authorized redirect URI lokal: `http://localhost:8787/api/auth/google/callback`
- Authorized redirect URI produksi: `https://<domain-datein>/api/auth/google/callback` (harus persis cocok dengan `${APP_URL}/api/auth/google/callback`)

### 10.2 Pengembangan Lokal

Salin `.dev.vars.example` menjadi `.dev.vars` (diabaikan git):

```ini
APP_URL=http://localhost:8787
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
JWT_SECRET=dev-local-secret-minimum-32-chars-hex
REGISTERED_ALLOW=true
```

Jalankan migrasi lokal dan dev server:

```bash
# Terapkan migrasi ke D1 lokal (Miniflare)
npx wrangler d1 migrations apply datein-db --local

# Jalankan pengembangan lokal (Vite SPA + Wrangler Worker)
npm run dev
```

### 10.3 Deployment ke Produksi (Cloudflare Workers + Static Assets + D1)

```bash
# 1. Terapkan migrasi skema terbaru ke D1 produksi (remote)
npx wrangler d1 migrations apply datein-db --remote

# 2. Typecheck, build frontend ke ./dist/web, lalu deploy Worker + Static Assets
npm run build
npx wrangler deploy
```

> **Catatan Operasional**:
> - Pastikan `vars.APP_URL` di `wrangler.jsonc` (atau Cloudflare Dashboard) sudah menunjuk ke URL produksi aktual sebelum `npx wrangler deploy` agar alur OAuth callback dan pemeriksaan CSRF `Origin` berjalan valid.
> - Selalu jalankan migrasi D1 (`--remote`) sebelum `npx wrangler deploy` apabila terdapat berkas migrasi baru di `migrations/`.
> - Untuk membuka atau menutup pendaftaran user baru di produksi tanpa mengubah kode, cukup perbarui variable `REGISTERED_ALLOW` (`"true"` / `"false"`) di Cloudflare Dashboard (Workers & Pages → `datein` → Settings → Variables and Secrets) atau pada `wrangler.jsonc` lalu deploy ulang.
