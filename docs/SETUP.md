# Panduan Setup & Deployment — datein

| Atribut | Detail |
| --- | --- |
| **Nama Produk** | datein |
| **Target Stack** | Cloudflare Workers + Workers Static Assets + Cloudflare D1 + Google OAuth 2.0 |
| **Dokumen Terkait** | [README](../README.md) · [PRD](./PRD.md) · [Architecture](./ARCHITECTURE.md) · [AGENTS.md](../AGENTS.md) |

Panduan langkah demi langkah untuk menyiapkan **Google OAuth**, menjalankan **datein** di lingkungan development lokal, dan melakukan deployment produksi ke **Cloudflare Workers + D1**.

> **Prasyarat**: Node.js LTS (disarankan v20+), `npm`, akun Google (untuk Google Cloud Console), dan akun Cloudflare (untuk deployment produksi via Wrangler).

---

## Bagian 1: Membuat Google OAuth Client ID & Client Secret

`datein` menggunakan **Google OAuth 2.0** untuk autentikasi kreator (tanpa password lokal).

### 1.1 Buat Project di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Klik pemilih project di pojok kiri atas → **New Project**.
3. Isi nama project (misal `datein`), lalu klik **Create** dan pastikan project tersebut terpilih aktif.

### 1.2 Konfigurasi Google Auth Platform (OAuth Consent Screen)
1. Buka menu **Google Auth Platform** (atau **APIs & Services → OAuth consent screen**), lalu klik **Get Started** jika belum pernah dikonfigurasi.
2. **App Information**: isi **App name** (misal `datein`) dan **User support email**.
3. **Audience**: pilih **External** agar bisa digunakan oleh akun Google umum, lalu isi email kontak developer dan klik **Create / Save**.
4. **Tambahkan Test Users** *(wajib saat Publishing status masih **Testing**)*:
   - Buka tab **Audience** → bagian **Test users** → klik **Add users**.
   - Masukkan alamat email Google yang akan digunakan untuk login saat development/uji coba, lalu klik **Save**.
5. **Scopes (`openid email profile`)**:
   - Aplikasi `datein` hanya meminta 3 scope non-sensitif bawaan: `openid`, `email`, dan `profile` (untuk membaca ID Google, email, nama, dan foto profil).
   - Jika ingin mencantumkannya secara eksplisit di tab **Data Access / Scopes**, pilih `openid`, `.../auth/userinfo.email`, dan `.../auth/userinfo.profile`.

### 1.3 Buat OAuth Client ID (Web Application)
1. Buka tab **Clients** → klik **Create Client** (atau **Credentials → Create Credentials → OAuth client ID**).
2. Pilih **Application type**: **Web application**, lalu isi **Name** (misal `datein-web`).
3. Tambahkan **Authorized JavaScript origins**:
   - `http://localhost:8787` *(utama untuk lokal via Wrangler)*
   - `http://localhost:5173` *(opsional, jika mengakses frontend via Vite dev server)*
   - `https://<domain>` *(produksi, misal `https://datein.<subdomain>.workers.dev` atau custom domain)*
4. Tambahkan **Authorized redirect URIs**:
   - `http://localhost:8787/api/auth/google/callback` *(utama untuk lokal via Wrangler)*
   - `http://localhost:5173/api/auth/google/callback` *(opsional, jika `APP_URL=http://localhost:5173`)*
   - `https://<domain>/api/auth/google/callback` *(produksi)*
5. Klik **Create**, lalu salin **Client ID** dan **Client Secret** yang muncul.

> **Penting**: Simpan nilai Client ID & Client Secret di `.dev.vars` (lokal) atau Cloudflare Workers Secrets (produksi). **Jangan pernah commit credential asli ke Git.**

---

## Bagian 2: Setup Development Lokal

### 2.1 Install Dependensi
```bash
npm install
```

### 2.2 Siapkan File `.dev.vars`
Salin template environment lokal:
```bash
cp .dev.vars.example .dev.vars
```

Generate `JWT_SECRET` acak (64 karakter hex / 32 byte):
```bash
openssl rand -hex 32
```

Buka `.dev.vars` dan isi seluruh variabel dengan nilai lokal Anda (jangan gunakan credential asli di dokumentasi atau repositori):
```env
APP_URL=http://localhost:8787
GOOGLE_CLIENT_ID=<google-client-id-anda>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<google-client-secret-anda>
JWT_SECRET=<hasil-openssl-rand-hex-32>
REGISTERED_ALLOW=true
```

**Catatan mengenai `REGISTERED_ALLOW`**:
- Set `REGISTERED_ALLOW=true` saat pertama kali login agar akun Google pertama Anda dapat didaftarkan ke database D1 lokal.
- Setelah akun berhasil terdaftar, Anda boleh mengubahnya kembali menjadi `REGISTERED_ALLOW=false` agar pendaftaran akun baru ditutup — akun yang sudah terdaftar tetap bisa login normal.

### 2.3 Jalankan Migrasi Database D1 Lokal
```bash
npm run db:migrate:local
```

### 2.4 Jalankan Server Development
```bash
npm run dev
```
Perintah ini menjalankan Vite dan `wrangler dev --port 8787` secara paralel.

> Jika folder `./dist/web` belum pernah di-build, jalankan `npm run build` satu kali terlebih dahulu agar aset SPA tersedia langsung melalui `http://localhost:8787`.

### 2.5 Buka Aplikasi
1. Buka [`http://localhost:8787`](http://localhost:8787) di browser.
2. Klik tombol login Google dan verifikasi Anda berhasil diarahkan ke `/dashboard`.

*(Opsional: jika ingin mengembangkan UI dengan Vite HMR di `http://localhost:5173`, ubah `APP_URL=http://localhost:5173` di `.dev.vars` dan pastikan origin serta redirect URI `http://localhost:5173` sudah didaftarkan di Google Cloud Console).*

---

## Bagian 3: Setup & Deploy Produksi (Cloudflare Workers + D1)

### 3.1 Login Wrangler & Buat Database D1
Pastikan Anda sudah login ke akun Cloudflare:
```bash
npx wrangler login
```

Buat database D1 produksi bernama `datein-db`:
```bash
npx wrangler d1 create datein-db
```
Catat nilai **`database_id`** (berformat UUID) yang ditampilkan pada output perintah tersebut.

### 3.2 Konfigurasi `wrangler.jsonc`
Buka `wrangler.jsonc`, lalu perbarui `database_id` dan `APP_URL` sesuai domain produksi Anda (tanpa *trailing slash* `/`):
```jsonc
{
  "vars": {
    "APP_URL": "https://<domain>",
    "REGISTERED_ALLOW": "false"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "datein-db",
      "database_id": "<database-id-dari-wrangler-d1-create>",
      "migrations_dir": "migrations"
    }
  ]
}
```
> **Tips pendaftaran akun pertama di produksi**: Set `"REGISTERED_ALLOW": "true"` sementara sebelum deploy pertama agar akun kreator Anda dapat terdaftar di D1 produksi. Setelah berhasil login pertama kali, ubah kembali ke `"false"` lalu jalankan `npm run deploy` lagi untuk menutup pendaftaran publik.

### 3.3 Set Secrets di Cloudflare Workers
Simpan seluruh secret produksi melalui Wrangler CLI (jangan ditulis di `wrangler.jsonc`):
```bash
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put JWT_SECRET
```
> Gunakan nilai `JWT_SECRET` baru khusus produksi hasil `openssl rand -hex 32` (pisahkan dari secret development lokal).

### 3.4 Jalankan Migrasi D1 Produksi (Remote)
```bash
npm run db:migrate:remote
```

### 3.5 Build & Deploy
```bash
npm run deploy
```
Perintah ini akan menjalankan `npm run build` (`tsc` + `vite build` ke `./dist/web`) lalu `wrangler deploy`. Catat URL Worker produksi yang diberikan Cloudflare (atau gunakan custom domain yang terhubung).

### 3.6 Update Redirect URI Produksi di Google Cloud Console
1. Kembali ke **Google Cloud Console → Google Auth Platform → Clients → `<nama-client-web>`**.
2. Pastikan nilai berikut sudah terdaftar dan persis sama dengan `APP_URL` di `wrangler.jsonc`:
   - **Authorized JavaScript origins**: `https://<domain>`
   - **Authorized redirect URIs**: `https://<domain>/api/auth/google/callback`
3. Klik **Save**, tunggu 1–5 menit bila perlu, lalu uji login di `https://<domain>`.

---

## Bagian 4: Troubleshooting Singkat

| Gejala / Error | Penyebab Umum | Cara Mengatasi |
| --- | --- | --- |
| **`Error 400: redirect_uri_mismatch`** di halaman Google | URL `redirect_uri` yang dikirim server (`${APP_URL}/api/auth/google/callback`) tidak cocok 100% dengan **Authorized redirect URIs** di Google Cloud Console (misal beda `http`/`https`, beda port `8787` vs `5173`, atau ada `/` di akhir `APP_URL`). | Pastikan `APP_URL` di `.dev.vars` (lokal) atau `wrangler.jsonc` (produksi) tidak memiliki *trailing slash* dan sama persis dengan URI di Google Cloud Console. Simpan perubahan lalu coba lagi setelah 1–5 menit. |
| **`Access blocked` / Error 403 (`access_denied`)** saat login Google | Status OAuth Consent Screen masih **Testing**, sedangkan email Google yang dipakai login belum masuk daftar **Test users**. | Buka **Google Cloud Console → Google Auth Platform → Audience → Test users → Add users**, tambahkan alamat email tersebut, lalu simpan. Untuk publik umum, klik **Publish App**. |
| **Redirect kembali ke `/?authError=registration_closed`** | Akun Google tersebut belum terdaftar di tabel `users` D1 dan nilai `REGISTERED_ALLOW` tidak diset ke `"true"` (*fail-safe default* server adalah `"false"`). | **Lokal**: set `REGISTERED_ALLOW=true` di `.dev.vars`, restart `npm run dev`, login sekali, lalu kembalikan ke `false` bila perlu.<br>**Produksi**: ubah `"REGISTERED_ALLOW": "true"` di `wrangler.jsonc`, `npm run deploy`, login sekali, lalu kembalikan ke `"false"` dan `npm run deploy` kembali. |
