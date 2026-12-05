# Product Requirements Document (PRD) — datein

| Atribut | Detail |
| --- | --- |
| **Nama Produk** | datein |
| **Platform** | Aplikasi Web SPA (Responsif Desktop & Mobile) |
| **Model Pengguna** | Multi-User (Isolasi data ketat per pemilik undangan) |
| **Target Deployment** | Cloudflare Workers + Workers Static Assets + Cloudflare D1 (Free Tier) |
| **Versi Dokumen** | 1.0 |
| **Status** | 📝 Foundation Spec Approved — Siap Implementasi MVP |
| **Dokumen Terkait** | [README](../README.md) · [Architecture & Deployment](./ARCHITECTURE.md) · [AGENTS.md](../AGENTS.md) · [Theme Skill](../.agents/skills/create-datein-theme/SKILL.md) |

---

## 1. Ringkasan Eksekutif & Visi Produk

**datein** adalah platform web multi-user untuk membuat, menyesuaikan, dan membagikan halaman ajakan kencan (*date invitation*) interaktif bertema dengan struktur pilihan fleksibel berbasis JSON.

Sering kali ajakan kencan dibuat melalui halaman statis sekali pakai (*hardcoded HTML/React*) yang hanya bisa digunakan untuk satu pasangan, memiliki pertanyaan yang kaku (misal selalu mengunci kolom daerah, makanan, dan aktivitas), sulit diubah tampilannya, serta tidak memiliki tempat penyimpanan jawaban yang aman bagi banyak pengguna.

**Visi Produk:**
Menjadikan **datein** sebagai platform ajakan kencan interaktif yang **sangat ekspresif secara visual melalui Theme Engine modular**, **fleksibel tanpa skema pertanyaan kaku** (sepenuhnya digerakkan oleh JSON), **aman dengan isolasi privasi multi-user**, serta **berjalan penuh di Cloudflare Free Tier ($0)**.

---

## 2. Latar Belakang & Masalah yang Diselesaikan

### Pemetaan Masalah Ajakan Kencan Konvensional ke Solusi `datein`

| No | Masalah pada Solusi Lama | Dampak bagi Pengguna | Solusi di `datein` |
| --- | --- | --- | --- |
| 1 | **Halaman ajakan *hardcoded* sekali pakai** (edit kode manual setiap kali ingin ganti teks, lokasi, atau penerima). | Tidak ramah non-programmer, lambat diperbarui, dan tidak bisa dipakai ulang untuk beberapa undangan berbeda. | Dashboard kreator (`/dashboard`, `/create`, `/edit/:slug`) untuk mengelola banyak undangan dengan slug unik secara mandiri. |
| 2 | **Skema pertanyaan kaku** (kolom database mengunci `daerah`, `makanan`, `aktivitas`). | Tidak bisa membuat ajakan bertema khusus (misal *movie marathon*, *museum trip*, *road trip*, atau *rating mood*). | Struktur **Document/JSON** (`config_json` & `answers_json`) dengan 5 tipe step universal (`single`, `multi`, `text`, `datetime`, `rating`). |
| 3 | **Desain menyatu erat dengan data** sehingga mengganti tampilan merusak logika form atau data jawaban. | Biaya pembuatan tema baru mahal dan berisiko memutus kompatibilitas undangan lama. | **Arsitektur Theme Engine 3 Lapisan** (Core Engine, Theme Library, Date Config JSON) yang memisahkan presentasi dari data. |
| 4 | **Halaman publik sering mengekspos data internal atau tidak terisolasi antar-user**. | Privasi kreator dan penerima ajakan berisiko bocor (email, `owner_id`, atau daftar jawaban orang lain). | Isolasi multi-user ketat berbasis `owner_id` di seluruh query D1 dan sanitasi ketat pada endpoint publik `/api/public/invites/:slug`. |
| 5 | **Pendaftaran terbuka tak terkendali pada deployment personal/komunitas kecil**. | Operator instance kesulitan membatasi akses akun baru pada deployment pribadi di kuota gratis. | Konfigurasi environment `REGISTERED_ALLOW` dengan perilaku **fail-safe default `"false"`** yang memblokir user baru tanpa memengaruhi user lama. |

---

## 3. Prinsip Desain & Arsitektur Fungsional

1. **Pemisahan 3 Lapisan Theme Engine (*Data–Engine–Theme Separation*)**
   Data undangan (`InviteConfig` dalam JSON), logika orkestrasi & API (Core Engine), serta tampilan interaktif (Theme Library) berdiri terpisah. Mengganti tema undangan (misal dari `playful-pastel` ke `midnight-cinema`) **tidak mengubah** konfigurasi step maupun data jawaban yang sudah tersimpan.
2. **Skema Pilihan Fleksibel Berbasis JSON (*Schema-Free Steps*)**
   Basis data tidak memiliki kolom kaku seperti `area`, `food`, atau `activity`. Setiap undangan mendefinisikan urutan `steps[]` sendiri menggunakan lima primitif interaksi (`single`, `multi`, `text`, `datetime`, `rating`).
3. **Isolasi Privasi Multi-User Ketat**
   Setiap kreator hanya dapat mengakses dan mengelola undangan serta respons miliknya sendiri (`owner_id = current_user.id`). Halaman publik `/d/:slug` hanya mengekspos konten ajakan aktif dan tidak pernah membocorkan identitas privat pemilik maupun daftar jawaban sebelumnya.
4. **Efisiensi Edge & Zero-Cost Cloudflare Free Tier**
   Seluruh aplikasi (SPA + REST API + SQLite D1) berjalan dalam satu unit deployment **Cloudflare Workers + Workers Static Assets + D1**, menggunakan Google OAuth 2.0 + stateless JWT (`HS256`) agar tetap jauh di bawah batas 10 ms CPU time Workers Free Tier.

---

## 4. Target Pengguna & Persona

### Persona 1 — Kreator Undangan ("Nadia")
- **Profil**: Pengguna yang ingin mengajak pasangan atau gebetan keluar dengan cara yang berkesan, personal, dan rapi di ponsel maupun desktop.
- **Tujuan**: Login cepat dengan akun Google, memilih tema yang cocok dengan suasana kencan (misal `cozy-coffee`), menyusun beberapa pertanyaan pilihan tempat/jam/pesan khusus, membagikan tautan `/d/:slug`, lalu memantau jawaban masuk di dashboard.
- **Kebutuhan di `datein`**: Builder step yang intuitif dengan *live preview*, pemilihan tema instan, salin tautan cepat, dan tampilan rekap respons yang jelas.

### Persona 2 — Penerima Ajakan / Responden ("Raka")
- **Profil**: Orang yang menerima tautan `/d/:slug` melalui WhatsApp, Telegram, atau Instagram DM dan membukanya lewat browser ponsel.
- **Tujuan**: Membuka halaman ajakan yang menyenangkan tanpa perlu login/daftar akun, memilih preferensi kencan langkah demi langkah, dan mengirim jawaban dengan umpan balik visual yang meriah.
- **Kebutuhan di `datein`**: Halaman publik yang cepat dimuat, mobile-first, interaktif sesuai tema, tanpa hambatan autentikasi.

### Persona 3 — Operator Instance Privat ("Khafabi")
- **Profil**: Pemilik deployment `datein` di akun Cloudflare Free Tier pribadi yang ingin menjaga instance tetap terkendali hanya untuk akun tertentu atau komunitas terbatas.
- **Tujuan**: Membuka pendaftaran sementara saat mengajak teman mendaftar (`REGISTERED_ALLOW="true"`), lalu menguncinya kembali (`REGISTERED_ALLOW="false"`) agar pengguna baru tidak bisa mendaftar sementara pengguna lama tetap login normal.
- **Kebutuhan di `datein`**: Saklar env `REGISTERED_ALLOW` yang *fail-safe* (`false` secara default) dan penyesuaian pesan UI otomatis melalui `GET /api/config`.

---

## 5. Ruang Lingkup Fitur & Functional Requirements (`FR`)

### 5.1 Autentikasi, Sesi & Gate Pendaftaran (`FR-AUTH`)

| ID | Kebutuhan Fungsional | Prioritas |
| --- | --- | --- |
| `FR-AUTH-01` | Pengguna dapat login menggunakan **Google OAuth 2.0 (Authorization Code Flow)** melalui `GET /api/auth/google` dan callback `GET /api/auth/google/callback` dengan verifikasi parameter `state` anti-CSRF. | MVP |
| `FR-AUTH-02` | Setelah autentikasi Google berhasil, sistem menerbitkan **stateless JWT (`HS256`)** menggunakan Web Crypto API (`crypto.subtle`) dan menyimpannya pada cookie `datein_session` dengan atribut `HttpOnly; Secure (saat HTTPS); SameSite=Lax; Path=/`. | MVP |
| `FR-AUTH-03` | Sistem membaca konfigurasi environment `REGISTERED_ALLOW` (`"true"` / `"false"`, **fail-safe default `"false"`** bila tidak diset). Saat `"false"`, setiap user baru yang email-nya belum terdaftar di tabel `users` **ditolak tanpa pengecualian** pada OAuth callback dan diarahkan (*redirect*) ke `/?authError=registration_closed`. User lama yang sudah ada di tabel `users` tetap dapat login normal. | MVP |
| `FR-AUTH-04` | Endpoint publik `GET /api/config` mengembalikan `{ registeredAllow: boolean }` agar antarmuka landing/login dapat menampilkan status pendaftaran (terbuka vs tertutup khusus pengguna terdaftar) secara transparan. | MVP |
| `FR-AUTH-05` | Endpoint `GET /api/auth/me` mengembalikan profil pengguna terautentikasi (`id`, `email`, `name`, `avatarUrl`, `createdAt`) atau `401 Unauthorized` jika sesi tidak valid/kedaluwarsa. | MVP |
| `FR-AUTH-06` | Endpoint `POST /api/auth/logout` menghapus cookie `datein_session` secara aman dan mengakhiri sesi di browser pengguna. | MVP |
| `FR-AUTH-07` | Pengguna terautentikasi dapat membuat, mendaftar, dan menghapus **API Key** (`POST /api/keys`, `GET /api/keys`, `DELETE /api/keys/:id`) untuk memberikan akses programatik ke seluruh endpoint terautentikasi. API Key dikirim via header `Authorization: Bearer <token>` atau `X-API-Key: <token>`. Endpoint `/api/keys*` hanya dapat diakses melalui sesi browser (*session-only*) untuk mencegah replikasi kunci mandiri. Maksimal 20 API key per pengguna. Raw token hanya dikembalikan sekali saat pembuatan. | MVP |

### 5.2 Manajemen Undangan & Step Builder JSON (`FR-INV`)

| ID | Kebutuhan Fungsional | Prioritas |
| --- | --- | --- |
| `FR-INV-01` | Pengguna terautentikasi dapat melihat daftar seluruh undangan miliknya pada `/dashboard` (`GET /api/invites`), mencakup judul, `slug`, tema aktif, status `is_active`, jumlah respons, tautan `/d/:slug`, dan waktu pembaruan terakhir. | MVP |
| `FR-INV-02` | Pengguna dapat membuat undangan baru di `/create` (`POST /api/invites`) dengan menentukan `title`, `slug` unik (URL-friendly), `theme` (dari daftar tema valid di registry), status `is_active`, serta konfigurasi `config` (disimpan sebagai `config_json`). | MVP |
| `FR-INV-03` | Builder mendukung penyusunan daftar `steps[]` dinamis tanpa kolom kaku, mencakup 5 tipe step: `single` (pilihan tunggal, termasuk opsi dengan `allowFreeText` + `freeTextPlaceholder` opsional seperti *"Lainnya"*), `multi` (pilihan ganda dengan opsi batas min/maks), `text` (isian teks bebas), `datetime` (pemilihan tanggal/waktu), dan `rating` (skala penilaian). | MVP |
| `FR-INV-04` | Pengguna dapat menambah, mengubah, mengurutkan ulang (*reorder*), dan menghapus step maupun opsi pilihan, disertai pratinjau langsung (*live preview*) sesuai tema yang dipilih sebelum menyimpan. | MVP |
| `FR-INV-05` | Pengguna dapat membuka detail undangan miliknya (`GET /api/invites/:slug`) dan memperbaruinya di `/edit/:slug` (`PUT /api/invites/:slug`), termasuk mengganti tema, mengedit step, atau menonaktifkan/mengaktifkan undangan (`is_active`). | MVP |
| `FR-INV-06` | Pengguna dapat menghapus undangan miliknya (`DELETE /api/invites/:slug`); penghapusan otomatis menghapus seluruh baris terkait pada tabel `responses` melalui `ON DELETE CASCADE`. | MVP |

### 5.3 Modular Theme Engine (`FR-THM`)

| ID | Kebutuhan Fungsional | Prioritas |
| --- | --- | --- |
| `FR-THM-01` | Platform menerapkan **Theme Engine Modular 3 Lapisan** berbasis kontrak TypeScript di `src/shared/theme-contract.ts` dan registrasi terpusat di `src/web/themes/registry.ts`. | MVP |
| `FR-THM-02` | Platform menyediakan **6 tema aktif**: `playful-pastel` (keepsake ceria dan maskot), `cozy-coffee` (struk kafe hangat dan efek uap), `midnight-cinema` (tiket sinema, spotlight dan maskot popcorn), `pixel-arcade` (pixel art dan gerak arcade), `plushie-cloud` (maskot plushie dan animasi lembut), serta `pocket-pet` (Mochi/Boba interaktif). Tema memakai animasi untuk memberi umpan balik dan menghormati `prefers-reduced-motion`. | MVP |
| `FR-THM-03` | Setiap tema menerima `ThemeComponentProps` yang seragam dan *controlled* (`answers`, `respondentName`, `onChangeAnswer`, `onChangeRespondentName`, `onSubmit`), me-render seluruh 5 tipe step (`single` termasuk input teks bebas di luar `<button>` untuk opsi `allowFreeText`, `multi`, `text`, `datetime`, `rating`), mendukung pembuka interaktif (`openerTitle`, `openerMessage`, opsi `playfulNoButton`), layar tiket/konfirmasi (`ticketTitle`, `ticketFooter`), mode `isPreview` untuk builder, efek `canvas-confetti` saat pengiriman sukses, serta merender teks deskripsi/pesan via modul global safe HTML (`src/web/themes/_safe-html.tsx` — `renderSafeHtml` & `extractLinksFromSafeHtml` dengan dukungan `{ tone: "dark" }` untuk tema gelap dan ekstraksi tautan di luar `<button>`). | MVP |
| `FR-THM-04` | Pengembang atau AI agent dapat menambahkan tema baru tanpa menyentuh backend API atau skema D1, dengan membuat folder tema yang memenuhi `ThemeDefinition`, menambahkan ID ke `THEME_IDS` di `src/shared/theme-contract.ts`, mendaftarkan metadata dan lazy entry di `src/web/themes/registry.ts`, serta mengikuti panduan [`.agents/skills/create-datein-theme/SKILL.md`](../.agents/skills/create-datein-theme/SKILL.md). | MVP |

### 5.4 Halaman Undangan Publik & Pengiriman Respons (`FR-PUB`)

| ID | Kebutuhan Fungsional | Prioritas |
| --- | --- | --- |
| `FR-PUB-01` | Siapa saja yang memiliki tautan `/d/:slug` dapat membuka halaman undangan **tanpa perlu login** melalui `GET /api/public/invites/:slug`. | MVP |
| `FR-PUB-02` | Halaman `/d/:slug` memuat komponen tema yang sesuai secara *lazy-loaded* dan memandu responden melewati pesan pembuka, daftar step interaktif, hingga layar konfirmasi sukses. | MVP |
| `FR-PUB-03` | Responden dapat mengirimkan nama (opsional sesuai konfigurasi `askRespondentName`) dan peta jawaban `answers` (`AnswersMap`) ke `POST /api/public/invites/:slug/respond`. Sistem memvalidasi kelengkapan step bertanda `required: true` dan format tipe jawaban sebelum menyimpan ke tabel `responses`. | MVP |
| `FR-PUB-04` | Jika `slug` tidak ditemukan atau berstatus nonaktif (`is_active = 0`), endpoint publik mengembalikan `404 Not Found` dan UI menampilkan halaman status undangan tidak tersedia secara ramah. | MVP |
| `FR-PUB-05` | Endpoint publik `GET /api/public/invites/:slug` **dilarang** mengembalikan `owner_id`, `email`, `google_sub`, atau data respons apa pun. | MVP |

### 5.5 Pemantauan Respons Pemilik (`FR-RSP`)

| ID | Kebutuhan Fungsional | Prioritas |
| --- | --- | --- |
| `FR-RSP-01` | Pemilik undangan dapat melihat seluruh respons yang masuk untuk undangan miliknya melalui `GET /api/invites/:slug/responses`, diurutkan dari terbaru (`submitted_at DESC`). | MVP |
| `FR-RSP-02` | Antarmuka rekap respons menampilkan `respondent_name` (atau penanda anonim bila kosong), `submitted_at`, serta pasangan pertanyaan dan jawaban yang dipetakan dari `answers_json` terhadap `config_json.steps` melalui `formatAnswerDisplay` (termasuk penguraian jawaban `single` bertipe `allowFreeText` menjadi `<Label Opsi>: <teks bebas>` dan tampilan *fallback* aman untuk `step.id` yang mungkin sudah dihapus/diubah setelah respons masuk). | MVP |
| `FR-RSP-03` | Dashboard menampilkan jumlah respons per undangan sehingga kreator langsung mengetahui undangan mana yang sudah dijawab. | MVP |

---

## 6. Aturan Bisnis Eksplisit (`BR`)

| ID | Kategori | Aturan Bisnis |
| --- | --- | --- |
| `BR-AUTH-01` | Gate Pendaftaran | Nilai `REGISTERED_ALLOW` hanya dianggap terbuka apabila bernilai string persis `"true"` (case-insensitive trim `"true"` direkomendasikan di parser). Nilai `"false"`, kosong, atau tidak didefinisikan **wajib** diperlakukan sebagai `false` (*fail-safe closed*). |
| `BR-AUTH-02` | User Baru vs User Lama | Saat callback Google OAuth, sistem mencari user berdasarkan `google_sub` atau `email` di tabel `users`. Jika **ditemukan**, user diizinkan login dan profil dasar (`name`, `avatar_url`) boleh disegarkan terlepas dari nilai `REGISTERED_ALLOW`. Jika **tidak ditemukan** dan `REGISTERED_ALLOW !== "true"`, pendaftaran ditolak tanpa pengecualian dan dialihkan ke `/?authError=registration_closed`. |
| `BR-AUTH-03` | Proteksi OAuth & Sesi | Permintaan login menghasilkan token `state` acak kriptografis yang disimpan di cookie `HttpOnly` singkat dan wajib cocok pada callback. Token sesi `datein_session` bertanda tangan `HS256` memiliki masa berlaku eksplisit (default 7 hari) dan ditolak bila signature tidak valid atau kedaluwarsa. |
| `BR-PRIV-01` | Isolasi Multi-User | Seluruh endpoint manajemen (`/api/invites`, `/api/invites/:slug`, `/api/invites/:slug/responses`) wajib menyertakan filter `owner_id = current_user.id` pada setiap query SQL D1. |
| `BR-PRIV-02` | Anti-Enumerasi Slug | Jika pengguna terautentikasi mengakses/mengubah/menghapus `:slug` milik pengguna lain, API wajib mengembalikan `404 Not Found` (bukan `403 Forbidden`) agar kepemilikan slug pengguna lain tidak dapat dienumerasi. |
| `BR-PRIV-03` | Sanitasi Payload Publik | Respons `GET /api/public/invites/:slug` hanya boleh memproyeksikan field publik (`slug`, `theme`, `title`, `config`, `isActive`). Field internal (`id`, `owner_id`, `email`, `responses`) dilarang ikut dalam `SELECT` maupun JSON response. |
| `BR-INV-01` | Format & Keunikan Slug | `slug` bersifat unik secara global (`invites.slug UNIQUE`), berformat huruf kecil, angka, dan tanda hubung (`^[a-z0-9][a-z0-9-]{2,62}[a-z0-9]$`), serta tidak boleh menggunakan kata tercadang sistem (misal `api`, `create`, `edit`, `dashboard`, `auth`, `admin`). Konflik slug mengembalikan `409 Conflict`. |
| `BR-INV-02` | Validasi `config_json` | `config_json` wajib lolos validasi skema Zod `InviteConfig` (minimal 1 step, maksimal batas wajar misal 20 step, ukuran JSON terkendali misal <= 64 KB) serta constraint SQLite `CHECK (json_valid(config_json))`. Nilai `theme` wajib terdaftar pada daftar ID tema valid. |
| `BR-INV-03` | Status Nonaktif | Undangan dengan `is_active = 0` tidak dapat diakses maupun dikirim jawabannya lewat endpoint publik (`/api/public/invites/:slug*` mengembalikan `404`), tetapi tetap dapat dikelola dan dilihat respons lamanya oleh pemilik melalui dashboard. |
| `BR-INV-04` | Penghapusan Cascade | Menghapus undangan (`DELETE /api/invites/:slug`) oleh pemilik akan menghapus permanen baris `invites` beserta seluruh baris terkait di `responses` melalui `FOREIGN KEY (invite_id) REFERENCES invites(id) ON DELETE CASCADE`. |
| `BR-RSP-01` | Integritas Kepemilikan Respons | Pada `POST /api/public/invites/:slug/respond`, kolom `invite_id`, `slug`, dan `owner_id` pada tabel `responses` **wajib** diambil dari hasil query server atas record `invites` aktif — bukan dari body request klien. |
| `BR-RSP-02` | Validasi Jawaban & Anti-Abuse | `answers_json` wajib valid terhadap daftar `steps` pada undangan (step `required: true` tidak boleh kosong; `single` berupa string opsi valid atau string ter-encode `__datein_freetext__:["optionId","freeText"]` via `encodeSingleFreeTextAnswer`/`parseSingleAnswer` untuk opsi `allowFreeText: true` dengan teks bebas wajib tidak kosong saat opsi tersebut dipilih — divalidasi di client via `getStepValidationError` dan di server via `validateAnswersAgainstConfig`; `multi` berupa array string sesuai batas `min`/`max`; `rating` berupa angka dalam rentang `min..max` atau default `1..5`; batas ukuran payload respons <= 32 KB). |

---

## 7. Alur Pengguna Utama (User Flows)

### 7.1 Flow Autentikasi Google OAuth & Gate `REGISTERED_ALLOW`

```mermaid
flowchart TD
    A["Pengguna membuka Landing Page (/)"] --> B["Frontend memanggil GET /api/config"]
    B --> C{"registeredAllow == true?"}
    C -->|"Ya"| D["Tampilkan tombol Masuk / Daftar dengan Google"]
    C -->|"Tidak (Default Fail-Safe)"| E["Tampilkan tombol Masuk dengan Google + info pendaftaran baru ditutup"]
    D --> F["Klik Login -> GET /api/auth/google"]
    E --> F
    F --> G["Set cookie state anti-CSRF & redirect ke Google OAuth Consent"]
    G --> H["Callback ke GET /api/auth/google/callback"]
    H --> I["Validasi state & tukar authorization code ke Google ID/UserInfo"]
    I --> J{"User sudah ada di tabel users?"}
    J -->|"Ya (User Lama)"| K["Terbitkan JWT HS256 ke cookie datein_session"]
    J -->|"Tidak (User Baru)"| L{"REGISTERED_ALLOW == 'true'?"}
    L -->|"Ya"| M["INSERT user baru ke tabel users"]
    M --> K
    L -->|"Tidak"| N["Tolak pendaftaran & redirect ke /?authError=registration_closed"]
    K --> O["Redirect ke /dashboard"]
```

### 7.2 Flow Pembuatan & Pengelolaan Undangan oleh Kreator

```mermaid
flowchart TD
    A["Kreator login di /dashboard"] --> B["Klik Buat Undangan (/create)"]
    B --> C["Isi judul, slug unik, dan pilih tema (playful-pastel / cozy-coffee / midnight-cinema / pixel-arcade / plushie-cloud / pocket-pet)"]
    C --> D["Susun langkah pertanyaan dinamis (single / multi / text / datetime / rating)"]
    D --> E["Lihat Live Preview komponen tema secara real-time"]
    E --> F["Klik Simpan -> POST /api/invites"]
    F --> G{"Validasi Zod & slug unik lolos?"}
    G -->|"Konflik slug (409) / invalid (400)"| C
    G -->|"Sukses (201)"| H["Simpan config_json ke D1 dengan owner_id = current_user.id"]
    H --> I["Salin tautan /d/:slug & bagikan ke pasangan"]
    I --> J["Pantau jawaban masuk via GET /api/invites/:slug/responses"]
```

### 7.3 Flow Interaksi Penerima di Halaman Publik `/d/:slug`

```mermaid
flowchart TD
    A["Penerima membuka /d/:slug (tanpa login)"] --> B["Frontend memanggil GET /api/public/invites/:slug"]
    B --> C{"Undangan ditemukan & is_active == 1?"}
    C -->|"Tidak (404)"| D["Tampilkan halaman undangan tidak tersedia / ditutup"]
    C -->|"Ya"| E["Lazy-load komponen tema sesuai invite.theme"]
    E --> F["Render pesan pembuka & langkah step-by-step dari config_json"]
    F --> G["Penerima mengisi pilihan (AnswersMap) & nama opsional"]
    G --> H["Klik Kirim -> POST /api/public/invites/:slug/respond"]
    H --> I{"Validasi step wajib & skema jawaban lolos?"}
    I -->|"Tidak (400)"| G
    I -->|"Ya (201)"| J["Simpan ke tabel responses di D1 (owner_id & invite_id dari server)"]
    J --> K["Tampilkan layar sukses tema + animasi canvas-confetti (jika aktif)"]
```

---

## 8. Peta Rute Frontend & Ringkasan Kontrak API

### 8.1 Rute Frontend (React Router v7)

| Rute | Akses | Fungsi Utama |
| --- | --- | --- |
| `/` | Publik | Landing page produk, tombol login Google OAuth, status dari `GET /api/config`, serta banner notifikasi apabila terdapat query `?authError=registration_closed`. |
| `/dashboard` | Terautentikasi | Daftar undangan milik kreator, indikator aktif/nonaktif, salin tautan `/d/:slug`, jumlah respons, serta tampilan daftar respons per undangan. |
| `/create` | Terautentikasi | Pembuatan undangan baru: metadata, slug, pemilih tema, step builder JSON dinamis, dan *live preview*. |
| `/edit/:slug` | Terautentikasi (Owner) | Penyuntingan undangan milik sendiri: ubah tema, sunting/tambah/hapus/urutkan step, toggle `is_active`, atau hapus undangan. |
| `/d/:slug` | Publik (Tanpa Login) | Halaman ajakan kencan interaktif yang me-render tema sesuai `invite.theme` dan mengirimkan jawaban ke backend. |

### 8.2 Ringkasan Endpoint API (`/api/*`)

| Kelompok | Endpoint | Akses | Ringkasan |
| --- | --- | --- | --- |
| **Konfigurasi** | `GET /api/config` | Publik | Mengembalikan `{ registeredAllow: boolean }`. |
| **Autentikasi** | `GET /api/auth/google` | Publik | Memulai Google OAuth 2.0 Authorization Code Flow + set state cookie. |
| **Autentikasi** | `GET /api/auth/google/callback` | Publik | Verifikasi state & OAuth code, cek `REGISTERED_ALLOW`, set cookie `datein_session`. |
| **Autentikasi** | `POST /api/auth/logout` | Publik/Auth | Menghapus cookie sesi `datein_session`. |
| **Autentikasi** | `GET /api/auth/me` | Terautentikasi | Mengembalikan profil user yang sedang login. |
| **Undangan** | `GET /api/invites` | Owner | Daftar undangan milik `current_user.id` (+ jumlah respons). |
| **Undangan** | `POST /api/invites` | Owner | Membuat undangan baru dengan validasi Zod & slug unik. |
| **Undangan** | `GET /api/invites/:slug` | Owner | Detail lengkap undangan milik `current_user.id`. |
| **Undangan** | `PUT /api/invites/:slug` | Owner | Memperbarui judul, tema, `config_json`, dan `is_active` undangan milik sendiri. |
| **Undangan** | `DELETE /api/invites/:slug` | Owner | Menghapus undangan milik sendiri (cascade ke `responses`). |
| **Respons** | `GET /api/invites/:slug/responses` | Owner | Daftar jawaban masuk untuk undangan milik `current_user.id`. |
| **Publik** | `GET /api/public/invites/:slug` | Publik | Mengambil payload publik undangan aktif (bebas `owner_id`/email/respons). |
| **Publik** | `POST /api/public/invites/:slug/respond` | Publik | Memvalidasi & menyimpan jawaban responden ke `responses`. |
| **API Keys** | `GET /api/keys` | Session-only | Daftar API key milik pengguna (tanpa `keyHash`). Ditolak `403` jika auth via API key. |
| **API Keys** | `POST /api/keys` | Session-only | Membuat API key baru (raw token hanya dikembalikan sekali). Maks 20 key per user. |
| **API Keys** | `DELETE /api/keys/:id` | Session-only | Mencabut API key (404 jika bukan milik sendiri). |
| **Agent** | `GET /skill.md` | Publik | Skill SKILL.md untuk AI agent dengan instruksi instalasi dan curl examples. `Cache-Control: public, max-age=300`. |

---

## 9. Non-Functional Requirements (`NFR`)

| ID | Kategori | Spesifikasi |
| --- | --- | --- |
| `NFR-SEC-01` | **Autentikasi Edge** | Menggunakan Google OAuth 2.0 + stateless JWT `HS256` via Web Crypto (`crypto.subtle`) di cookie `datein_session` (`HttpOnly; Secure; SameSite=Lax`). Menghindari PBKDF2 / autentikasi password lokal demi kepatuhan batas 10 ms CPU time & batas 100.000 iterasi `workerd` di Cloudflare Free Tier. |
| `NFR-SEC-02` | **Isolasi Privasi & Anti-IDOR** | Semua query D1 untuk data owner memakai *prepared statements* (`.bind(...)`) dengan predikat `owner_id = ?`. Endpoint publik dilarang membocorkan `owner_id`, email, atau respons. |
| `NFR-PERF-01` | **Performa & Kuota Free Tier** | Aset statis SPA di-serve oleh Cloudflare Workers Static Assets tanpa memakan kuota eksekusi Worker (`run_worker_first: ["/api/*"]`). Komponen tema di-*code-split* (*lazy import*) sehingga halaman `/d/:slug` hanya mengunduh 1 tema aktif. |
| `NFR-DATA-01` | **Integritas Data D1** | Memanfaatkan indeks eksplisit (`idx_invites_owner_id`, `idx_responses_invite_id`, `idx_responses_owner_id`), `UNIQUE` constraint pada `slug`/`email`/`google_sub`, `ON DELETE CASCADE`, dan validasi `json_valid(...)`. |
| `NFR-UX-01` | **Responsivitas & Estetika** | Seluruh halaman builder maupun 6 tema aktif (`playful-pastel`, `cozy-coffee`, `midnight-cinema`, `pixel-arcade`, `plushie-cloud`, `pocket-pet`) bersifat *mobile-first* (optimal di layar 360px–1440px+), berkarakter melalui maskot/animasi interaktif sesuai tema, memiliki kontras terbaca, dan menghormati navigasi keyboard serta `prefers-reduced-motion` untuk animasi/confetti. |
| `NFR-EXT-01` | **Ekstensibilitas Tema** | Penambahan tema baru terisolasi pada 1 folder di `src/web/themes/<theme-id>/` + 1 entri di `src/web/themes/registry.ts` + 1 ID valid di `src/shared/theme-contract.ts`, tanpa migrasi database. |

---

## 10. Roadmap & Prioritas Rilis

### Phase 1 — MVP (Core Release)
- Autentikasi Google OAuth 2.0, stateless JWT (`datein_session`), dan saklar `REGISTERED_ALLOW` (fail-safe `"false"`) + `GET /api/config`.
- Skema D1 3 tabel tipis (`users`, `invites`, `responses`) dengan pola Document/JSON & indeks inti.
- CRUD undangan lengkap (`/dashboard`, `/create`, `/edit/:slug`) dengan step builder untuk 5 tipe step (`single`, `multi`, `text`, `datetime`, `rating`) dan *live preview*.
- Arsitektur Theme Engine Modular (`src/shared/theme-contract.ts` & `src/web/themes/registry.ts`) + **6 tema aktif**: `playful-pastel`, `cozy-coffee`, `midnight-cinema`, `pixel-arcade`, `plushie-cloud`, `pocket-pet`, dengan karakter dan animasi interaktif yang menghormati `prefers-reduced-motion`.
- Halaman publik `/d/:slug` bebas login dengan efek `canvas-confetti` dan pengiriman jawaban ke `responses`.
- Tampilan rekap respons bagi pemilik undangan (`GET /api/invites/:slug/responses`).

### Phase 2 — Peningkatan Pengalaman & Ekosistem Tema
- Enam tema aktif menjadi koleksi awal; penambahan tema musiman/khusus mengikuti workflow skill `.agents/skills/create-datein-theme/SKILL.md`, termasuk karakter/animasi bertujuan dan dukungan `prefers-reduced-motion`.
- Duplikasi (*clone*) undangan yang sudah ada & template *preset* skenario kencan (misal *Coffee Date*, *Movie Night*, *Weekend Getaway*).
- Opsi ekspor ringkasan jawaban (salin teks rapi untuk WhatsApp/kalender atau file `.ics`).
- Batasan respons opsional (misal kode PIN ringan per undangan atau tutup otomatis setelah tanggal tertentu).

### Out of Scope (Tidak Masuk MVP)
- Login berbasis email + kata sandi lokal (sengaja tidak diimplementasikan untuk menghindari beban PBKDF2 di Free Tier dan manajemen reset password).
- Unggah file media/gambar kustom ke object storage (R2/S3); gambar opsi pada MVP menggunakan emoji atau URL gambar opsional.
- Notifikasi email/WhatsApp otomatis pihak ketiga secara *real-time*.

---

## 11. Keputusan Teknis yang Telah Disepakati

1. **Deployment Tunggal di Cloudflare Workers + Static Assets + D1**: Menggunakan pola `wrangler.jsonc` dengan `main: "src/worker/index.ts"`, `assets` (`directory: "./dist/web"`, `binding: "ASSETS"`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`), dan D1 binding `DB` (`datein-db`). Spesifikasi lengkap tersedia di [Architecture & Deployment](./ARCHITECTURE.md).
2. **Backend & Validasi**: TypeScript + **Hono** + **Zod** di atas Cloudflare Workers runtime.
3. **Frontend Stack**: **React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router v7 + Lucide React + `canvas-confetti`**.
4. **Database Document-Style di Cloudflare D1**: 4 tabel (`users`, `invites`, `responses`, `api_keys`) — tiga tabel inti menyimpan `config_json` dan `answers_json`, dipilih dibanding Pure Workers KV demi *strong consistency*, keunikan `slug`/`email`, batas 100k writes/hari, dan fungsi JSON SQLite.
5. **Autentikasi Edge Tanpa Password Lokal**: Google OAuth 2.0 + stateless JWT `HS256` (`crypto.subtle`) dalam cookie `datein_session`, dilengkapi gerbang pendaftaran `REGISTERED_ALLOW` (default fail-safe `"false"`).
