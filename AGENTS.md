# AGENTS.md — Panduan & Aturan Kerja Repo datein

Dokumen ini berisi aturan kerja **wajib** bagi setiap AI agent maupun developer yang melakukan perubahan pada repositori **datein**.

---

## 1. Aturan Wajib Changelog

Setiap pengerjaan atau perubahan pada repositori ini **WAJIB** dicatat di [`CHANGELOG.md`](./CHANGELOG.md) dengan ketentuan ketat berikut:

1. **Format 1 Baris per Pengerjaan (Terbaru di Atas)**:
   - Setiap entri di `CHANGELOG.md` wajib berupa **1 baris padat** yang langsung menjelaskan ringkasan perubahan, diletakkan di bagian paling atas daftar (terbaru di atas), dengan format:
     ```markdown
     - [YYYY-MM-DD] <ringkasan singkat padat>
     ```
2. **File Detail untuk Perubahan Kompleks**:
   - Jika detail pengerjaan tidak muat atau terlalu panjang untuk 1 baris, **WAJIB** buat file terpisah di `changelog/details/YYYY-MM-DD-<slug>.md` yang memuat rincian lengkap perubahan.
   - Baris pada `CHANGELOG.md` **wajib menyertakan tautan (link)** menuju file detail tersebut, contoh:
     ```markdown
     - [2026-12-03] Ringkasan perubahan singkat ([detail](./changelog/details/2026-12-03-contoh-slug.md))
     ```
3. **Batas Maksimal 200 Baris untuk `CHANGELOG.md` & Aturan Arsip**:
   - Total baris pada `CHANGELOG.md` **TIDAK BOLEH melebihi 200 baris**.
   - Sebelum atau saat menambahkan entri baru, agent/developer **WAJIB mengecek jumlah baris `CHANGELOG.md`** (misal `wc -l CHANGELOG.md`).
   - Jika penambahan entri baru menyebabkan total baris **mencapai atau melebihi 200 baris**, pindahkan entri-entri lama ke file arsip di folder [`changelog/archived/`](./changelog/archived/) (misal `changelog/archived/CHANGELOG-YYYY-MM.md` atau `changelog/archived/CHANGELOG-part-N.md`), lalu sisakan header + entri terbaru di `CHANGELOG.md` agar total baris selalu **≤ 200 baris**.

---

## 2. Aturan Stack & Engineering `datein`

1. **Kompatibilitas Cloudflare Workers + Static Assets & D1**:
   - Target runtime & deployment proyek adalah **Cloudflare Workers + Workers Static Assets** (`wrangler.jsonc` + `src/worker/index.ts` Hono + `ASSETS` binding + `run_worker_first: ["/api/*"]` + deploy via `wrangler deploy`) dengan database **Cloudflare D1 (`datein-db`, SQLite)** dan validasi **Zod** (lihat [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)).
   - Gunakan **Web Standard APIs** (`crypto.subtle`, `fetch`, `Response`, `URL`, `TextEncoder`) dan library yang kompatibel dengan Workers/edge runtime (Hono, Zod).
   - **DILARANG** menggunakan library Node.js native yang tidak kompatibel dengan Workers runtime (seperti `fs`, `net`, `bcrypt`/`argon2` native C++).
   - **DILARANG** menjalankan operasi CPU berat seperti PBKDF2 iterasi tinggi di request handler (ingat batas **10 ms CPU time** pada Cloudflare Workers Free plan).
2. **Isolasi Multi-User (`owner_id`) Ketat**:
   - Semua endpoint API terautentikasi dan seluruh query D1 untuk dashboard, builder, manajemen invite, dan pembacaan responses **WAJIB** menegakkan filter kepemilikan `owner_id = current_user.id` untuk mencegah IDOR.
   - Endpoint publik `/api/public/*` **TIDAK BOLEH** membocorkan `owner_id`, email pemilik, informasi akun internal, maupun data respons milik siapa pun.
3. **Konfigurasi Pendaftaran (`REGISTERED_ALLOW`) Ketat**:
   - Pembatasan pendaftaran akun baru **WAJIB** di-enforce di **server-side** pada handler Google OAuth callback (bukan hanya menyembunyikan tombol di UI).
   - Saat nilai environment variable `REGISTERED_ALLOW` bukan `"true"`, server **WAJIB menolak seluruh pendaftar baru tanpa pengecualian** sambil **tetap mengizinkan login** bagi user yang sudah terdaftar di D1.
4. **Skema JSON Fleksibel (Anti-Kolom Kaku Domain Date)**:
   - **DILARANG** menambahkan kolom kaku spesifik domain date (seperti `daerah`, `makanan`, `aktivitas`, `budget`, dsb.) ke tabel `invites` atau `responses`.
   - Simpan seluruh konfigurasi/opsi pertanyaan dinamis di kolom `config_json` dan seluruh jawaban responden di kolom `answers_json` (tervalidasi via Zod).
5. **Aturan Pembuatan Tema Baru (WAJIB Menggunakan Skill)**:
   - Sebelum membuat atau memodifikasi tema undangan, agent **WAJIB membaca [`.agents/skills/create-datein-theme/SKILL.md`](./.agents/skills/create-datein-theme/SKILL.md)** agar langsung memakai kontrak resmi tanpa perlu membaca kode backend, migrasi, builder, atau dashboard secara berlebihan.
   - Setiap tema baru wajib menyentuh 3 tempat secara sinkron **tanpa merusak tema lain atau URL invite lama**:
     1. Buat modul tema mandiri di `src/web/themes/<theme-id>/index.tsx` (dengan `default export` komponen tema).
     2. Tambahkan `<theme-id>` ke array/tuple `THEME_IDS` di `src/shared/theme-contract.ts` (wajib agar validasi backend menerima tema baru).
     3. Daftarkan metadata + *lazy entry* (`React.lazy(() => import("./<theme-id>"))`) di `src/web/themes/registry.ts` agar code-splitting tetap terjaga.
6. **Sinkronisasi Dokumentasi & Migrasi D1**:
   - Setiap perubahan fitur, kontrak endpoint, atau skema data **WAJIB** disinkronkan ke dokumen sumber kebenaran:
     - [`docs/PRD.md`](./docs/PRD.md) — spesifikasi produk & kebutuhan fungsional.
     - [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — arsitektur Cloudflare Workers + Workers Static Assets (`wrangler.jsonc`, `src/worker/`) + D1 (`datein-db`), autentikasi, kontrak API, & deployment (`wrangler deploy`).
   - Setiap perubahan skema D1 **WAJIB** dibuat melalui file migrasi SQL terversi baru di folder `migrations/` (misal `migrations/0002_<nama>.sql`); **JANGAN** mengubah file migrasi yang sudah diterapkan.
