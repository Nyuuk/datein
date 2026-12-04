# Detail Perubahan: Inisiasi Dokumentasi, Aturan Kerja, Changelog, & Skill Tema `datein`

- **Tanggal:** 2026-12-03
- **Ringkasan:** Fondasi dokumentasi produk/arsitektur, tata kelola repositori, sistem changelog terkelola, serta skill pembuatan tema cepat zero-explore untuk project `datein`.

## Rincian Perubahan

1. **Dokumentasi Produk, Arsitektur, & Panduan Repo**
   - `docs/PRD.md`: Spesifikasi produk, alur multi-user builder & public invite, konfigurasi `REGISTERED_ALLOW`, serta kebutuhan fungsional `datein`.
   - `docs/ARCHITECTURE.md`: Arsitektur Cloudflare Workers + Workers Static Assets (`wrangler.jsonc`, `src/worker/index.ts` Hono, `ASSETS` binding, `run_worker_first: ["/api/*"]`, `wrangler deploy`) + Cloudflare D1 (`datein-db`, SQLite), isolasi `owner_id`, skema JSON fleksibel (`config_json`, `answers_json`), dan alur Google OAuth.
   - `README.md`: Ringkasan produk, fitur inti, prinsip desain utama, tabel 5 rute aplikasi (`/`, `/dashboard`, `/create`, `/edit/:slug`, `/d/:slug`), ringkasan stack/deployment, indeks dokumentasi, dan status proyek.

2. **Aturan Kerja Agent & Developer (`AGENTS.md`)**
   - Menetapkan standar changelog 1 baris per pengerjaan (terbaru di atas), file detail di `changelog/details/`, dan batas ketat 200 baris dengan arsip otomatis ke `changelog/archived/`.
   - Menetapkan guardrail engineering: kompatibilitas Cloudflare Workers + Static Assets & D1 (`wrangler.jsonc`, `src/worker/`, Web Standard APIs, Hono, Zod, tanpa library Node native / CPU berat), isolasi ketat `owner_id`, enforcement server-side `REGISTERED_ALLOW` pada Google OAuth callback, larangan kolom domain kaku pada tabel `invites`/`responses`, kewajiban memakai skill `create-datein-theme` (termasuk sinkronisasi `THEME_IDS` di `src/shared/theme-contract.ts` dan lazy registration di `src/web/themes/registry.ts`), serta sinkronisasi `docs/PRD.md`, `docs/ARCHITECTURE.md`, dan migrasi D1 baru di `migrations/`.

3. **Sistem Changelog**
   - `CHANGELOG.md`: Inisialisasi header, pengingat aturan batas 200 baris, dan entri perdana.
   - `changelog/details/2026-12-03-init-docs-rules-skill.md`: Dokumen rincian inisialisasi ini.
   - `changelog/archived/.gitkeep`: Placeholder direktori arsip changelog.

4. **Skill Pembuatan Tema Cepat (`.agents/skills/create-datein-theme/SKILL.md`)**
   - Menyediakan panduan self-contained dengan prinsip *Zero-Explore* agar agent cukup membaca `src/shared/theme-contract.ts` (`THEME_IDS`) dan `src/web/themes/registry.ts` tanpa memindai backend, migrasi, builder, atau dashboard.
   - Menyertakan kontrak TypeScript lengkap (`THEME_IDS`, `ThemeId`, `StepType`, `StepOption`, `InviteStep`, `InviteConfig`, `AnswersMap`, `ThemeComponentProps`, `ThemeMeta`, `ThemeDefinition`), alur pembuatan tema 3 file (`src/web/themes/<theme-id>/index.tsx`, `THEME_IDS` di `src/shared/theme-contract.ts`, dan lazy entry `React.lazy` di `src/web/themes/registry.ts`), boilerplate siap pakai untuk seluruh 5 tipe step (termasuk batas `min`/`max` pada `multi`) + opener + mode preview + tiket hasil, serta guardrails mobile-first, isolasi CSS, kontras a11y, dan `prefers-reduced-motion`.
