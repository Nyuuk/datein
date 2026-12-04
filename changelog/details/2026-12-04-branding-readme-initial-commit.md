# Detail Perubahan — Integrasi Branding, `.gitignore`, dan Pembaruan `README.md` (`2026-12-04`)

## Ringkasan

Menyinkronkan identitas visual **datein** (*Warm Editorial Stationery*) ke seluruh antarmuka web, metadata HTML, dokumentasi utama `README.md`, serta memperketat `.gitignore` sebelum commit awal.

## Perubahan yang Dilakukan

1. **Komponen Brand Reusable (`src/web/components/BrandLogo.tsx`)**:
   - Membuat komponen `BrandLogo` yang merender emblem SVG amplop undangan & segel lilin hati (`viewBox="0 0 128 128"`) selaras dengan `public/logo.svg` dan `docs/BRANDING.md` (ukuran ikon `sm` dan `md` keduanya `h-8 w-8` / `32 × 32 px` sesuai batas minimum `docs/BRANDING.md`).
   - Mendukung prop `showWordmark?: boolean` (default `true`), `size?: "sm" | "md"` (default `"md"`), dan `className?: string`.
   - Menambahkan aksesibilitas: `aria-hidden="true"` pada SVG dekoratif saat dipasangkan dengan wordmark teks `"datein."`, serta `role="img"` + `aria-label="datein"` saat dirender tanpa wordmark.

2. **Integrasi Navbar & Landing Page (`src/web/components/Navbar.tsx`, `src/web/pages/LandingPage.tsx`)**:
   - Mengganti teks polos `"datein"` di dalam `<Link to="/">` pada `Navbar.tsx` dengan `<BrandLogo />` sambil mempertahankan kelas fokus, `min-h-[44px]`, tautan navigasi, dan menu seluler.
   - Menggunakan `<BrandLogo />` pada header dan `<BrandLogo size="sm" />` pada footer `LandingPage.tsx` tanpa mengubah copy maupun tata letak utama.

3. **Metadata HTML & Ikon (`index.html`) & Aset Lockup (`public/brand/logo-lockup.svg`)**:
   - Menambahkan `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` dan `<meta name="theme-color" content="#BE123C" />`.
   - Menambahkan tag Open Graph (`og:type`, `og:title`, `og:description`) dan Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`).
   - Menambahkan kartu latar belakang `#FFFDFB` berborder `#E2E8F0` pada `public/brand/logo-lockup.svg` agar wordmark `#0F172A` dan tagline `#475569` tetap kontras pada mode terang maupun gelap GitHub.

4. **Keamanan `.gitignore`**:
   - Menambahkan aturan `.env`, `.env.*`, dan `!.env.example` di samping entri existing (`node_modules/`, `dist/`, `.wrangler/`, `.dev.vars`, `.DS_Store`, `*.log`).

5. **Pembaruan `README.md`**:
   - Menambahkan hero banner terpusat (`./public/brand/banner.svg`), tagline, dan badge stack (`Cloudflare Workers`, `Cloudflare D1`, `React 19`, `TypeScript`, `Hono`, `Tailwind CSS v4`, `Zod`).
   - Memperbarui bagian Tentang `datein`, Fitur Utama, Galeri 6 Tema Interaktif (sesuai `src/web/themes/registry.ts`), Branding & Identitas Visual (`./public/brand/logo-lockup.svg` + tautan ke `docs/BRANDING.md` dan `DESIGN.md`), Arsitektur & Peta Rute, Quick Start (`package.json` & `docs/SETUP.md`), Struktur Proyek, dan Dokumentasi Terkait, serta menghapus status usang *"siap MVP"*.
