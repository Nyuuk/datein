# Panduan Identitas Visual & Branding `datein`

Dokumen ini menjadi acuan resmi identitas visual dan penggunaan aset merek **datein**, selaras dengan [`DESIGN.md`](../DESIGN.md) dan registri tema pada [`src/web/themes/registry.ts`](../src/web/themes/registry.ts).

---

## 1. Konsep & Karakter: *Warm Editorial Stationery*

`datein` memisahkan identitas visual **Platform Shell** (halaman Landing, Dashboard, Builder) dari **Public Themes** (halaman undangan yang dibuka responden):

- **Platform Shell** mengusung konsep ***Warm Editorial Stationery***: kanvas alabaster hangat (`#FFFDFB`), permukaan kertas bersih (`#FFFFFF`), tinta slate berkarakter editorial (`#0F172A` & `#475569`), garis tipis (*hairline*) `#E2E8F0`, serta satu aksen rose yang terarah (`#BE123C` / `#E11D48`).
- **Motif Inti Merek**: Amplop undangan terlipat (*folded invitation envelope*) dengan tab tiket kenang-kenangan (*keepsake ticket*) yang terselip di bagian atas dan segel lilin hati berwarna rose (*rose wax-seal heart*) pada lipatan tengah.
- **Public Themes** memiliki kebebasan ekspresi material, warna, maskot, dan suara visual masing-masing, namun tetap terikat pada kontrak fungsional formulir yang sama.

---

## 2. Daftar Aset Logo & Kegunaannya

Seluruh aset vektor dibangun menggunakan SVG murni tanpa skrip eksternal, tanpa *external font import*, dan tanpa filter blur sehingga konsisten di browser modern maupun pratinjau GitHub README.

| Aset | Lokasi File | Dimensi (`viewBox`) | Kegunaan Utama |
| :--- | :--- | :--- | :--- |
| **Favicon** | [`public/favicon.svg`](../public/favicon.svg) | `0 0 64 64` | Ikon tab browser (16px–32px), bookmark, dan pintasan aplikasi web. Menggunakan latar rounded square `#BE123C` agar kontras di mode terang maupun gelap. |
| **Brand Mark** | [`public/logo.svg`](../public/logo.svg) | `0 0 128 128` | Mark utama di kartu identitas, avatar repositori/organisasi, halaman login, atau penanda merek berdiri sendiri tanpa wordmark. |
| **Horizontal Lockup** | [`public/brand/logo-lockup.svg`](../public/brand/logo-lockup.svg) | `0 0 420 120` | Header dokumentasi, presentasi, dan tautan merek horizontal yang menampilkan ikon mark + wordmark `datein.` + tagline `UNDANGAN KENCAN INTERAKTIF`. |
| **Hero Banner** | [`public/brand/banner.svg`](../public/brand/banner.svg) | `0 0 1200 420` | Banner hero `README.md` GitHub dan halaman pengenalan repositori, lengkap dengan pratinjau kartu keepsake dan 6 swatch tema resmi. |

---

## 3. Aturan Penggunaan

### Ruang Kosong (*Clearspace*) & Ukuran Minimum

- **Clearspace**: Sisakan ruang kosong minimal sebesar **25% lebar mark** (sekitar `32px` pada skala `128px`) di sekeliling `logo.svg` dan `logo-lockup.svg` agar tidak bertabrakan dengan elemen teks atau tombol lain.
- **Ukuran Minimum**:
  - `public/favicon.svg`: minimum `16 × 16 px`.
  - `public/logo.svg`: minimum `32 × 32 px` di UI digital.
  - `public/brand/logo-lockup.svg`: minimum lebar `180 px` agar tagline tetap terbaca.

### Do's & Don'ts

| Yang Dianjurkan (Do's) | Yang Dilarang (Don'ts) |
| :--- | :--- |
| Gunakan `public/logo.svg` pada latar terang (`#FFFDFB`, `#FFFFFF`, atau `#F8FAFC`). | Jangan memeras, memutar, atau mengubah rasio aspek (`aspect-ratio`) SVG. |
| Gunakan `public/favicon.svg` ketika membutuhkan ikon kontras tinggi pada ukuran sangat kecil (`≤ 32px`). | Jangan menambahkan efek *drop shadow* berat, gradien pelangi, atau kilau neon pada logo. |
| Pertahankan urutan dan hex warna resmi pada wordmark (`#0F172A` dengan titik aksen `#E11D48`). | Jangan mengganti warna segel rose dengan warna lain di luar palet Platform Shell. |
| Gunakan `font-family` sistem (`ui-sans-serif, system-ui, ...`) pada aset SVG GitHub agar rendering stabil. | Jangan menyematkan `<script>`, `<foreignObject>`, atau `@import` font eksternal ke dalam aset SVG brand. |

---

## 4. Palet Warna Resmi Platform Shell

Palet ini mengendalikan seluruh tampilan antarmuka pembuat undangan (Landing, Dashboard, Builder, dan Responses Modal).

| Token | Nama | Hex | Kegunaan |
| :--- | :--- | :--- | :--- |
| `canvas` | **Alabaster** | `#FFFDFB` | Latar kanvas utama aplikasi dan permukaan kartu stationery hangat. |
| `surface` | **Paper** | `#FFFFFF` | Latar kartu konten, input formulir, dan panel modal utama. |
| `ink-primary` | **Ink Slate** | `#0F172A` | Teks judul, wordmark, garis kontur ikon utama, dan data primer. |
| `ink-muted` | **Muted Slate** | `#475569` | Subjudul, label bantuan, metadata, dan teks sekunder. |
| `rose-primary` | **Primary Rose** | `#BE123C` | Tombol aksi utama (`rose-700`), penekanan editorial, dan latar favicon. |
| `rose-accent` | **Accent Rose** | `#E11D48` | Aksen fokus, segel hati, titik wordmark, dan indikator aktif (`rose-600`). |
| `rose-soft` | **Soft Rose** | `#FFF1F2` | Latar chip terpilih, tab tiket *keepsake*, dan badge lembut (`rose-50`). |
| `hairline` | **Hairline** | `#E2E8F0` | Garis pemisah tipis (*divider*), bingkai kartu, dan kisi stationery (`slate-200`). |

---

## 5. Palet 6 Tema Undangan (*Public Themes*)

Sesuai [`src/web/themes/registry.ts`](../src/web/themes/registry.ts), **datein** menyediakan enam tema undangan interaktif dengan kombinasi 3 warna pratinjau (*preview colors*):

| ID Tema | Nama Tampilan | Tagline | Mood Tags | Preview Colors (3 Swatch) |
| :--- | :--- | :--- | :--- | :--- |
| `playful-pastel` | **Playful Pastel** | Ceria, manis, penuh warna | `ceria`, `hangat`, `manis`, `casual` | `#FFF1F2` · `#F9A8D4` · `#FB7185` |
| `cozy-coffee` | **Cozy Coffee** | Hangat, tenang, artisanal | `hangat`, `tenang`, `artisanal`, `intimate` | `#FAF6F0` · `#9A5B2F` · `#2C1E18` |
| `midnight-cinema` | **Midnight Cinema** | Romantis, elegan, sinematik | `romantis`, `elegan`, `malam`, `sinematik` | `#0B1020` · `#131B2E` · `#F59E0B` |
| `pixel-arcade` | **Pixel Quest** | 8-bit RPG date, pixel hero & love meter | `pixel`, `retro`, `playful`, `unik` | `#FEF9EF` · `#DB2777` · `#1E1B4B` |
| `plushie-cloud` | **Plushie Cuddle** | Boneka beruang empuk & awan pastel manis | `boneka`, `imut`, `pastel`, `hangat` | `#FAF5FF` · `#EC4899` · `#4C1D95` |
| `pocket-pet` | **Pocket Pet** | Peliharaan virtual gemas yang ikut nemenin | `pet`, `interaktif`, `gemas`, `playful` | `#ECFDF5` · `#10B981` · `#064E3B` |

> **Catatan:** Pada `public/brand/banner.svg`, setiap tema diwakili oleh warna aksen khasnya: `#FB7185` (Playful Pastel), `#9A5B2F` (Cozy Coffee), `#F59E0B` (Midnight Cinema), `#DB2777` (Pixel Quest), `#EC4899` (Plushie Cuddle), dan `#10B981` (Pocket Pet).

---

## 6. Tipografi & *Tone of Voice*

### Tipografi Platform Shell

- **Sans-serif UI & Wordmark**: `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif` (mengikuti default Tailwind CSS v4 pada Platform Shell).
- **Hirarki Visual**:
  - *Display / Headline*: Bobot `700`–`800` (*bold/extrabold*) dengan `tracking-tight` (`-0.025em` s.d. `-0.04em`) untuk ketegasan editorial.
  - *Body & Label*: Bobot `400`–`600` pada ukuran `14px`–`16px` dengan `leading-relaxed` agar formulir builder dan daftar respons nyaman dipindai.
  - *Micro-label / Tagline / Kode Hex*: Huruf kapital dengan *letter-spacing* lebar (`0.1em`–`0.2em`) atau monospace (`ui-monospace, SFMono-Regular, Menlo, monospace`) untuk nilai teknis seperti kode warna dan slug.

### Tone of Voice

1. **Hangat & Personal**: Gunakan bahasa Indonesia yang akrab, tulus, dan tidak kaku—seperti menulis kartu undangan untuk seseorang yang spesial (contoh: *"Ajak orang spesialmu dengan cara yang berkesan."*).
2. **Lugas & Terstruktur**: Pada bagian Dashboard dan Builder, hindari kalimat bertele-tele; utamakan kejelasan aksi dan label formulir.
3. **Tenang & Tidak Berlebihan**: Hindari penggunaan tanda seru berlebihan atau emoji dekoratif sebagai pengganti label fungsional. Biarkan pilihan tema dan pertanyaan yang membawa suasana.
