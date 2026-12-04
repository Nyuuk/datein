# Opsi Free Text Pilihan Tunggal & Safe HTML Global Tema

Ringkasan pembaruan fitur opsi teks bebas (*free text*) pada langkah pilihan tunggal (`single`), migrasi rendering *safe HTML* ke seluruh tema aktif, serta sinkronisasi skill tema dan dokumentasi resmi.

## 1. Opsi Free Text pada Pilihan Tunggal (`single`)

- **Kontrak & Codec (`src/shared/theme-contract.ts`)**:
  - Menambahkan field opsional `allowFreeText?: boolean` dan `freeTextPlaceholder?: string` pada `StepOption`.
  - Menambahkan konstanta `FREE_TEXT_ANSWER_PREFIX` (`"__datein_freetext__:"`), tipe `ParsedSingleAnswer`, serta helper `encodeSingleFreeTextAnswer(optionId, freeText)` dan `parseSingleAnswer(val)` agar jawaban pilihan tunggal dengan teks bebas tetap tersimpan sebagai `string` di `AnswersMap` tanpa perubahan kolom atau migrasi skema D1.
- **Validasi Skema & Jawaban (`src/shared/schemas.ts`, `src/web/themes/_utils.ts`)**:
  - `stepOptionSchema` & `inviteStepSchema` membatasi `allowFreeText` hanya untuk step bertipe `single`.
  - `validateAnswersAgainstConfig` (server) dan `getStepValidationError` / `isStepAnswered` (client via `src/web/themes/_utils.ts`) memvalidasi bahwa isian teks bebas wajib tidak kosong saat opsi `allowFreeText` dipilih, serta menolak payload berprefiks free-text pada opsi yang tidak mendukungnya.
  - `formatAnswerDisplay` mengurai jawaban free-text menjadi `<Label Opsi>: <teks bebas>` (atau fallback aman) untuk tampilan tiket konfirmasi maupun rekap di `src/web/components/ResponsesModal.tsx`.
- **Builder (`src/web/components/InviteBuilder.tsx`)**:
  - Menambahkan toggle *Opsi free text* dan input `freeTextPlaceholder` pada `OptionRow` khusus step bertipe `single`, serta aksi cepat `addFreeTextOpt` (opsi *"Lainnya"* dengan placeholder default).
- **UI Seluruh Tema (`src/web/themes/*`)**:
  - Seluruh 6 tema aktif (`playful-pastel`, `cozy-coffee`, `midnight-cinema`, `pixel-arcade`, `plushie-cloud`, `pocket-pet`) memakai `parseSingleAnswer` & `encodeSingleFreeTextAnswer` dan merender `<input type="text">` di luar `<button>` saat opsi `allowFreeText` dipilih.

## 2. Migrasi Global Safe HTML (`src/web/themes/_safe-html.tsx`)

- Mengadopsi modul shared `src/web/themes/_safe-html.tsx` (`renderSafeHtml` & `extractLinksFromSafeHtml`, termasuk opsi `{ tone: "dark" }` untuk tema gelap seperti `midnight-cinema`) ke seluruh 6 tema aktif.
- `openerMessage`, `step.description`, dan `ticketFooter` dirender melalui `renderSafeHtml(...)` dengan tag HTML *allowlist* aman dan *auto-link* URL (termasuk label `"Lihat di Google Maps"` untuk tautan Google Maps).
- `option.description` pada step `single` dan `multi` diproses lewat `extractLinksFromSafeHtml(...)` sehingga teks deskripsi tetap di dalam `<button>` sedangkan elemen `<a>` dirender di luar `<button>` tanpa *nested interactive elements*.

## 3. Sinkronisasi Skill Tema & Dokumentasi

- Memperbarui [`.agents/skills/create-datein-theme/SKILL.md`](../../.agents/skills/create-datein-theme/SKILL.md): kontrak `StepOption` + helper `encodeSingleFreeTextAnswer`/`parseSingleAnswer`, dokumentasi `src/web/themes/_safe-html.tsx` (`tone: "dark"`), boilerplate terbaru berbasis `../_safe-html` dan `../_utils`, serta guardrail wajib untuk keduanya.
- Memperbarui [`docs/PRD.md`](../../docs/PRD.md) dan [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) terkait kontrak `StepOption`, encoding & validasi jawaban `single` free-text, tampilan rekap, dan utilitas global `src/web/themes/_safe-html.tsx` + `src/web/themes/_utils.ts`.
