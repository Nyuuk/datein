<div align="center">

![datein banner](./public/brand/banner.svg)

<h3>Buat ajakan kencan interaktif bertema, bagikan tautannya, dan biarkan dia memilih momennya.</h3>

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare_D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![React 19](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white)](https://hono.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)](https://zod.dev/)

</div>

---

## Tentang `datein`

**datein** adalah aplikasi web *full-stack* **multi-user** untuk membuat, menyesuaikan, dan membagikan halaman ajakan kencan (*date invitation*) interaktif bertema dengan alur pertanyaan dinamis berbasis JSON. Seluruh aplikasi berjalan dalam satu unit deployment di atas **Cloudflare Workers + Workers Static Assets + Cloudflare D1**.

Siapa penggunanya?
- **Kreator (Pembuat Undangan)**: Login menggunakan akun Google, menyusun pertanyaan kencan sesuai rencana lewat builder, memilih salah satu dari enam tema interaktif dengan *live preview*, membagikan tautan `/d/:slug`, dan memantau rekap jawaban melalui dashboard.
- **Penerima Undangan**: Membuka tautan publik `/d/:slug` langsung dari ponsel atau desktop **tanpa perlu login**, merespons ajakan pembuka, mengisi pilihan langkah demi langkah, dan menerima tiket konfirmasi di akhir alur.

---

## Fitur Utama

- **Google OAuth 2.0 + Kontrol Pendaftaran (`REGISTERED_ALLOW`)**: Autentikasi tanpa password lokal menggunakan Google OAuth 2.0 dan sesi *stateless* JWT (`HS256` via Web Crypto `crypto.subtle`) dalam cookie `HttpOnly; SameSite=Lax` (`datein_session`). Pengaturan `REGISTERED_ALLOW` (dengan perilaku *fail-safe* tertutup jika bukan `"true"`) ditegakkan di server pada callback OAuth untuk menolak pendaftar baru sambil tetap mengizinkan login pengguna yang sudah terdaftar di D1.
- **Dynamic Step Builder Berbasis JSON**: Susun 1–20 langkah pertanyaan tanpa kolom database domain yang kaku. Mendukung 5 tipe step universal (`single` dengan opsi `allowFreeText`, `multi`, `text`, `datetime`, dan `rating`) yang disimpan tervalidasi Zod di kolom `config_json` dan `answers_json`.
- **6 Tema Interaktif + Tombol "Tidak" Playful + `canvas-confetti` + Safe HTML**: Setiap undangan dapat diganti temanya kapan saja melalui arsitektur *lazy-loaded* (`React.lazy`). Mendukung tombol "Tidak" interaktif (`playfulNoButton`) yang tetap menghormati `prefers-reduced-motion`, efek selebrasi `canvas-confetti`, serta perender HTML aman *allowlisted* (`src/web/themes/_safe-html.tsx`) untuk pemformatan teks ringan dan tautan yang dapat diklik.
- **Isolasi Multi-User Ketat (`owner_id`)**: Seluruh endpoint terautentikasi (`/api/invites/*`) dan query D1 menegakkan kepemilikan `owner_id = current_user.id`. Endpoint publik (`/api/public/*`) tidak membocorkan `owner_id`, email pemilik, maupun data respons milik pengguna lain.
- **Tiket Konfirmasi & Dashboard Rekap Respons**: Setelah penerima mengirimkan jawaban di `/d/:slug`, halaman tema menampilkan kartu/tiket konfirmasi personal. Kreator dapat menyalin tautan, mengaktifkan/menonaktifkan undangan, menyunting langkah, dan meninjau seluruh respons di `/dashboard`.

---

## Galeri 6 Tema Interaktif

Seluruh tema terdaftar secara terpusat di [`src/shared/theme-contract.ts`](./src/shared/theme-contract.ts) dan [`src/web/themes/registry.ts`](./src/web/themes/registry.ts) dengan *code-splitting* otomatis per tema:

| ID Tema | Nama | Tagline | Mood Tags | Preview Hex Colors |
| :--- | :--- | :--- | :--- | :--- |
| `playful-pastel` | **Playful Pastel** | Ceria, manis, penuh warna | `ceria`, `hangat`, `manis`, `casual` | `#FFF1F2` · `#F9A8D4` · `#FB7185` |
| `cozy-coffee` | **Cozy Coffee** | Hangat, tenang, artisanal | `hangat`, `tenang`, `artisanal`, `intimate` | `#FAF6F0` · `#9A5B2F` · `#2C1E18` |
| `midnight-cinema` | **Midnight Cinema** | Romantis, elegan, sinematik | `romantis`, `elegan`, `malam`, `sinematik` | `#0B1020` · `#131B2E` · `#F59E0B` |
| `pixel-arcade` | **Pixel Quest** | 8-bit RPG date, pixel hero & love meter | `pixel`, `retro`, `playful`, `unik` | `#FEF9EF` · `#DB2777` · `#1E1B4B` |
| `plushie-cloud` | **Plushie Cuddle** | Boneka beruang empuk & awan pastel manis | `boneka`, `imut`, `pastel`, `hangat` | `#FAF5FF` · `#EC4899` · `#4C1D95` |
| `pocket-pet` | **Pocket Pet** | Peliharaan virtual gemas yang ikut nemenin | `pet`, `interaktif`, `gemas`, `playful` | `#ECFDF5` · `#10B981` · `#064E3B` |

---

## Branding & Identitas Visual

<p align="center">

![datein logo lockup](./public/brand/logo-lockup.svg)

</p>

Identitas Platform Shell **datein** mengusung konsep ***Warm Editorial Stationery*** (terpisah dari ekspresi bebas tiap tema publik) dengan motif amplop undangan, tab tiket *keepsake*, dan segel lilin hati berwarna rose.

| Aset / Token | Lokasi / Nilai | Keterangan |
| :--- | :--- | :--- |
| **Favicon** | [`public/favicon.svg`](./public/favicon.svg) | Ikon tab browser (`64×64` viewBox, latar `#BE123C`). |
| **Brand Mark** | [`public/logo.svg`](./public/logo.svg) | Mark utama amplop + segel lilin hati (`128×128` viewBox) & dasar komponen [`BrandLogo.tsx`](./src/web/components/BrandLogo.tsx). |
| **Horizontal Lockup** | [`public/brand/logo-lockup.svg`](./public/brand/logo-lockup.svg) | Lockup mark + wordmark `datein.` + tagline (`420×120` viewBox). |
| **Hero Banner** | [`public/brand/banner.svg`](./public/brand/banner.svg) | Banner hero repositori dan `og:image` / `twitter:image` (`1200×420` viewBox). |
| **Palet Shell Utama** | `#FFFDFB` · `#0F172A` · `#BE123C` · `#E11D48` · `#FFF1F2` | Alabaster canvas, Ink Slate, Primary Rose, Accent Rose, dan Soft Rose (ditambah `#FFFFFF` surface, `#475569` muted ink, dan `#E2E8F0` hairline). |

Panduan lengkap penggunaan aset, *clearspace*, tipografi, dan arah desain tersedia di [`docs/BRANDING.md`](./docs/BRANDING.md) dan [`DESIGN.md`](./DESIGN.md).

---

## Arsitektur & Peta Rute

### Ringkasan Stack

- **Runtime & Static Hosting**: **Cloudflare Workers + Workers Static Assets** (`wrangler.jsonc`, entrypoint `src/worker/index.ts`, output SPA `./dist/web`, `run_worker_first: true`, `not_found_handling: "single-page-application"`).
- **API & Validasi**: **Hono** + **Zod** (`src/worker/routes/*`, `src/shared/schemas.ts`) dengan autentikasi Google OAuth 2.0 + JWT `HS256` (`crypto.subtle`).
- **Database**: **Cloudflare D1** (`datein-db`, binding `DB`) dengan 3 tabel utama di [`migrations/0001_init.sql`](./migrations/0001_init.sql):
  - `users` (`id`, `google_sub`, `email`, `name`, `avatar_url`, `created_at`)
  - `invites` (`id`, `slug`, `owner_id`, `theme`, `title`, `config_json`, `is_active`, `created_at`, `updated_at`)
  - `responses` (`id`, `invite_id`, `slug`, `owner_id`, `respondent_name`, `answers_json`, `submitted_at`)
- **Frontend SPA**: **React 19 + Vite 6 + TypeScript + Tailwind CSS v4 + React Router v7 + Lucide React + `canvas-confetti`**.

### Peta Rute Frontend & API

| Rute / Prefix | Akses | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik | Landing page, pemeriksaan status sesi & `REGISTERED_ALLOW`, serta tombol masuk Google. |
| `/dashboard` | Terproteksi | Daftar undangan milik kreator, salin tautan `/d/:slug`, aktif/nonaktif, dan modal rekap respons. |
| `/create` | Terproteksi | Pembuat undangan baru: pemilih 6 tema, step builder JSON, dan *live preview*. |
| `/edit/:slug` | Terproteksi | Sunting judul, tema, status, maupun langkah pada undangan yang sudah ada. |
| `/d/:slug` | Publik | Halaman undangan kencan interaktif bagi penerima (tanpa login). |
| `/api/*` | Worker API | Endpoint konfigurasi (`/api/config`), autentikasi (`/api/auth/*`), manajemen undangan (`/api/invites/*`), dan publik (`/api/public/*`). |

---

## Memulai Cepat (Quick Start)

### Prasyarat

- **Node.js LTS** (disarankan v20+) & **npm**
- **Akun Google** (Google Cloud Console untuk Google OAuth Client ID & Secret)
- **Akun Cloudflare** (untuk deployment ke Workers & D1 via Wrangler)

### Langkah Menjalankan Secara Lokal

1. **Clone repositori & install dependensi**:
   ```bash
   git clone <url-repositori-anda> datein
   cd datein
   npm install
   ```

2. **Siapkan variabel lingkungan lokal (`.dev.vars`)**:
   ```bash
   cp .dev.vars.example .dev.vars
   openssl rand -hex 32
   ```
   Isi `.dev.vars` dengan `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, dan `REGISTERED_ALLOW=true` (untuk pendaftaran akun pertama).

3. **Jalankan migrasi D1 lokal**:
   ```bash
   npm run db:migrate:local
   ```

4. **Jalankan server development** (Vite + Wrangler lokal secara paralel):
   ```bash
   npm run dev
   ```
   > Jika folder `./dist/web` belum ada, jalankan `npm run build` satu kali terlebih dahulu agar aset SPA tersedia langsung melalui Wrangler.

### Perintah Penting (`package.json`)

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Vite dan `wrangler dev --port 8788` secara paralel. |
| `npm run typecheck` | Memeriksa tipe TypeScript untuk root, frontend (`tsconfig.web.json`), dan worker (`tsconfig.worker.json`). |
| `npm test` | Menjalankan seluruh unit & API test menggunakan Vitest (`vitest run`). |
| `npm run build` | Memeriksa tipe web lalu mem-build SPA ke `./dist/web`. |
| `npm run db:migrate:local` | Menerapkan migrasi D1 pada database lokal Wrangler. |
| `npm run db:migrate:remote` | Menerapkan migrasi D1 pada database produksi `datein-db`. |
| `npm run deploy` | Menjalankan `npm run build` lalu deploy ke Cloudflare Workers via `wrangler deploy`. |

Untuk panduan lengkap konfigurasi Google Cloud Console dan deployment produksi ke Cloudflare Workers + D1, lihat [`docs/SETUP.md`](./docs/SETUP.md).

---

## Struktur Proyek

```text
datein/
├── .agents/skills/create-datein-theme/  # Skill panduan membuat/memodifikasi tema
├── changelog/                           # Detail pengerjaan & arsip changelog
├── docs/                                # Dokumentasi PRD, arsitektur, setup, & branding
├── migrations/                          # Migrasi SQL Cloudflare D1 (0001_init.sql)
├── public/                              # Aset statis publik (favicon.svg, logo.svg, brand/)
├── src/
│   ├── shared/                          # Kontrak tema & skema validasi Zod (shared web + worker)
│   ├── web/
│   │   ├── components/                  # Navbar, BrandLogo, InviteBuilder, ResponsesModal, dll.
│   │   ├── lib/                         # API client, AuthContext, preset template undangan
│   │   ├── pages/                       # LandingPage, DashboardPage, Create/Edit, PublicInvitePage
│   │   └── themes/                      # 6 modul tema lazy-loaded, _safe-html.tsx, _utils.ts, registry.ts
│   └── worker/
│       ├── lib/                         # JWT, cookie, origin, config, ID helpers
│       ├── middleware/                  # Auth middleware
│       ├── repositories/                # Query D1 users, invites, responses
│       ├── routes/                      # Route handlers Hono (config, auth, invites, public)
│       └── index.ts                     # Entrypoint Worker & fallback Static Assets
├── tests/                               # Vitest unit & API security tests
├── DESIGN.md                            # Arah desain Platform Shell & Public Themes
├── AGENTS.md                            # Aturan kerja wajib di repositori datein
├── CHANGELOG.md                         # Catatan ringkas perubahan (maks. 200 baris)
├── index.html                           # Entry HTML + metadata OG/Twitter & favicon/logo
├── package.json                         # Script & dependensi proyek
└── wrangler.jsonc                       # Konfigurasi Cloudflare Workers, Assets, & D1
```

---

## Dokumentasi Terkait

| Dokumen | Deskripsi |
| :--- | :--- |
| [Product Requirements Document (`docs/PRD.md`)](./docs/PRD.md) | Visi produk, persona, *Functional Requirements*, *Business Rules*, dan alur pengguna. |
| [Architecture & Deployment (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md) | Arsitektur Cloudflare Workers + Static Assets + D1, skema JSON, kontrak API, dan keamanan OAuth/JWT. |
| [Panduan Setup & Deployment (`docs/SETUP.md`)](./docs/SETUP.md) | Langkah menyiapkan Google OAuth, development lokal, migrasi D1, dan deploy produksi. |
| [Panduan Branding (`docs/BRANDING.md`)](./docs/BRANDING.md) | Konsep *Warm Editorial Stationery*, daftar aset logo, aturan *clearspace*, palet warna resmi, dan *tone of voice*. |
| [Design Direction (`DESIGN.md`)](./DESIGN.md) | Prinsip desain Platform Shell vs Public Themes. |
| [Create Theme Skill (`.agents/skills/create-datein-theme/SKILL.md`)](./.agents/skills/create-datein-theme/SKILL.md) | Panduan membuat atau memodifikasi tema undangan sesuai kontrak `ThemeDefinition`. |
| [Aturan Repositori (`AGENTS.md`)](./AGENTS.md) | Aturan wajib engineering, isolasi `owner_id`, `REGISTERED_ALLOW`, tema, dan changelog. |
| [Changelog (`CHANGELOG.md`)](./CHANGELOG.md) | Riwayat ringkas kronologis perubahan proyek. |
