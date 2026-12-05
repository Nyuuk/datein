# Changelog - datein

> **Aturan**: Maksimal **200 baris**, format **1 baris per pengerjaan** (terbaru di atas). Cek `wc -l CHANGELOG.md` sebelum menambah entri. Jika detail panjang, tulis di `changelog/details/YYYY-MM-DD-<slug>.md` dan tautkan di sini. Jika mencapai/melebihi 200 baris, arsipkan entri lama ke `changelog/archived/` (lihat [`AGENTS.md`](./AGENTS.md)).

- [2026-12-05] Code-review fixes: 192-bit entropy, CSRF skip for api_key, deleteError state, ARCHITECTURE 4.4, sha256Hex dedup, empty Bearer→401, skill.ts schema, 6 test groups ([detail](./changelog/details/2026-12-05-api-keys-and-agent-skill.md))
- [2026-12-05] Implementasi API Key auth (Bearer/X-API-Key, SHA-256, session-only key management) dan AI Agent Skill endpoint GET /skill.md ([detail](./changelog/details/2026-12-05-api-keys-and-agent-skill.md))
- [2026-12-04] Integrasi komponen BrandLogo, metadata HTML/OG, proteksi .env di .gitignore, dan pembaruan README.md ([detail](./changelog/details/2026-12-04-branding-readme-initial-commit.md))
- [2026-12-04] Tambah opsi free text pada pilihan tunggal dan aktifkan safe HTML di seluruh tema + skill tema ([detail](./changelog/details/2026-12-04-single-freetext-and-global-safe-html.md))
- [2026-12-04] Tambah safe HTML renderer allowlisted, ekstraksi link opsi single/multi, dan perbaikan overflow mobile/fieldset pada tema pixel-arcade beserta unit test.
- [2026-12-04] Render URL dan tautan Google Maps yang dapat diklik pada deskripsi langkah dan opsi single tema pixel-arcade.
- [2026-12-03] Perbaiki gerak tombol Tidak dan audit reduced-motion pada enam tema ([detail](./changelog/details/2026-12-03-theme-no-button-motion.md))
- [2026-12-03] Upgrade animasi/karakter di enam tema, perbaiki interaksi Pocket Pet, perbarui kontrak dan dokumentasi tema ([detail](./changelog/details/2026-12-03-theme-animations-and-characters.md))
- [2026-12-03] Perbaiki kontras opsi tema, responsivitas baris builder, dan aksesibilitas navigasi.
- [2026-12-03] Audit UI antislop: desain, aksesibilitas, loading/error states, builder, dashboard, tema, landing, reduced motion, dan copy ([detail](./changelog/details/2026-12-03-ui-audit.md))
- [2026-12-03] Tambah panduan setup & deployment (Google OAuth, dev lokal, Cloudflare Workers + D1, troubleshooting) di docs/SETUP.md dan tautkan di README.md
- [2026-12-03] Perbaiki 6 temuan code review: JWT malformed sig → 401, cookie %enc rusak → fallback, UNIQUE constraint invite → 409, text/datetime validasi tipe, auth email fallback, fix deskripsi vite.config di changelog; tambah test regresi ([detail](./changelog/details/2026-12-03-code-review-fixes.md))
- [2026-12-03] Implementasi MVP datein end-to-end (Fase 1–5): scaffolding, backend Hono 13 endpoint, 3 tema, frontend SPA 5 halaman, 81 test lulus, typecheck ✅, build ✅, migrasi D1 ✅, sinkronisasi ARCHITECTURE.md ([detail](./changelog/details/2026-12-03-implement-mvp.md))
