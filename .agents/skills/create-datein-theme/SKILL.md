---
name: create-datein-theme
description: Panduan self-contained & hemat token untuk membuat atau memodifikasi tema undangan interaktif pada project datein. Wajib dipakai setiap kali user meminta membuat tema baru, mendesain variasi visual/mood undangan, atau memperbaiki UI tema di src/web/themes/ tanpa membaca kode backend, builder, atau dashboard.
---

# Create `datein` Theme (Zero-Explore Skill)

Skill ini dirancang agar pembuatan tema baru di **`datein`** selesai cepat, konsisten dengan kontrak TypeScript, aman di mobile, dan **ultra-hemat token**.

---

## 1. Prinsip "Zero-Explore" (Wajib Dipatuhi)

Untuk menghemat konteks dan menghindari eksplorasi yang tidak perlu:

- **TIDAK PERLU dibaca:**
  - `src/worker/` dan `wrangler.jsonc` (backend Cloudflare Workers Hono, `ASSETS` binding, OAuth, API endpoints)
  - `migrations/` (skema D1 SQLite `datein-db`)
  - Halaman/komponen **Builder**, **Dashboard**, **Auth**, atau **Responses**
  - Tema lain (kecuali user secara eksplisit meminta meniru atau me-refaktor tema tertentu)
- **CUKUP baca & sentuh 2 file registry/kontrak berikut saja (plus file tema baru):**
  1. `src/shared/theme-contract.ts` — **wajib** untuk menambahkan `<theme-id>` ke tuple/array `THEME_IDS` (dipakai validasi Zod backend) dan memastikan kontrak tipe.
  2. `src/web/themes/registry.ts` — **wajib** untuk mengecek `id` yang sudah ada dan mendaftarkan metadata + lazy loader (`React.lazy`).

---

## 2. Kontrak TypeScript Lengkap (`src/shared/theme-contract.ts`)

Semua tema **WAJIB** mematuhi kontrak berikut tanpa mengubah bentuk props atau menambah ketergantungan ke API/fetch langsung:

```ts
import type { ComponentType } from "react";

export const THEME_IDS = [
  "playful-pastel",
  "cozy-coffee",
  "midnight-cinema",
  "pixel-arcade",
  "plushie-cloud",
  "pocket-pet",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type StepType = "single" | "multi" | "text" | "datetime" | "rating";

export interface StepOption {
  id: string;
  label: string;
  emoji?: string;
  description?: string;
  imageUrl?: string;
  allowFreeText?: boolean;
  freeTextPlaceholder?: string;
}

export const FREE_TEXT_ANSWER_PREFIX = "__datein_freetext__:";

export interface ParsedSingleAnswer {
  optionId: string;
  freeText: string;
  isFreeText: boolean;
}

export function encodeSingleFreeTextAnswer(optionId: string, freeText: string): string {
  return `${FREE_TEXT_ANSWER_PREFIX}${JSON.stringify([optionId, freeText])}`;
}

export function parseSingleAnswer(val: unknown): ParsedSingleAnswer | null {
  if (typeof val !== "string") return null;
  if (val.startsWith(FREE_TEXT_ANSWER_PREFIX)) {
    try {
      const parsed: unknown = JSON.parse(val.slice(FREE_TEXT_ANSWER_PREFIX.length));
      if (
        Array.isArray(parsed) &&
        parsed.length === 2 &&
        typeof parsed[0] === "string" &&
        typeof parsed[1] === "string"
      ) {
        return {
          optionId: parsed[0],
          freeText: parsed[1],
          isFreeText: true,
        };
      }
      return null;
    } catch {
      return null;
    }
  }
  return {
    optionId: val,
    freeText: "",
    isFreeText: false,
  };
}

export interface InviteStep {
  id: string;
  type: StepType;
  label: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  options?: StepOption[];
  min?: number;
  max?: number;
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

### 2.1 Helper Jawaban Pilihan Tunggal + Free Text (`src/shared/theme-contract.ts` & `src/web/themes/_utils.ts`)

Opsi `single` dapat mengaktifkan `allowFreeText: true` (misal opsi *"Lainnya"*) dengan placeholder opsional `freeTextPlaceholder`. Agar tetap kompatibel dengan tipe `AnswersMap` (`Record<string, string | string[] | number>`):
- Gunakan `encodeSingleFreeTextAnswer(optionId, freeText)` untuk menyandi pilihan + isian teks ke string berprefiks `__datein_freetext__:["<optionId>","<freeText>"]`.
- Gunakan `parseSingleAnswer(answers[step.id])` untuk membaca `optionId`, `freeText`, dan flag `isFreeText` baik untuk jawaban biasa maupun free-text.
- Keduanya di-re-export dari `src/web/themes/_utils.ts` bersama `isStepAnswered`, `getStepValidationError`, `formatAnswerDisplay`, dan `fireConfetti`. Selalu pakai `getStepValidationError` & `formatAnswerDisplay` dari `../_utils` agar validasi wajib isi free-text dan format tampilan tiket (`Label Opsi: teks bebas`) konsisten di seluruh tema.

### 2.2 Modul Shared Safe HTML (`src/web/themes/_safe-html.tsx`)

Untuk merender teks deskripsi atau pesan kreator yang mungkin berisi formatting HTML ringan atau URL/tautan Google Maps secara aman (tanpa `dangerouslySetInnerHTML`):
- **`renderSafeHtml(html, options?)`**: Mem-parse HTML dengan daftar tag terizinkan (*allowlist*: `b`, `strong`, `i`, `em`, `u`, `s`, `small`, `code`, `mark`, `br`, `p`, `ul`, `ol`, `li`, `span`, `a` hanya `http://`/`https://`), membuang `<script>`/`<style>` dan protokol berbahaya, serta otomatis menautkan URL polos (URL Google Maps dilabeli `"Lihat di Google Maps"`). Wajib dipakai untuk `config.openerMessage`, `step.description`, dan `config.ticketFooter`.
- **`extractLinksFromSafeHtml(html, options?)`**: Mengembalikan `{ nodesWithoutLinks, hasBodyContent, links }`. Wajib dipakai untuk `option.description` pada step `single` dan `multi` karena elemen `<a>` **tidak boleh berada di dalam `<button>`** (*nested interactive elements* melanggar spesifikasi HTML & aksesibilitas). Render `nodesWithoutLinks` (saat `hasBodyContent === true`) di dalam `<button>`, lalu render `links` sebagai `<a href={link.href} target="_blank" rel="noopener noreferrer">` **di luar `<button>`**.
- **Opsi tema gelap (`SafeHtmlOptions`)**: Untuk tema berlatar gelap (seperti `midnight-cinema`), teruskan `{ tone: "dark" }` (atau kustomisasi `anchorClassName`, `codeClassName`, `markClassName`) ke `renderSafeHtml` dan `extractLinksFromSafeHtml` agar warna tautan, `<code>`, dan `<mark>` memiliki kontras WCAG AA yang memadai.

---

## 3. Langkah Cepat Pembuatan Tema (3 File + Verifikasi)

Membuat tema baru hanya menyentuh **3 tempat kecil** berikut (tanpa mengubah tema lain atau URL invite lama):

### Langkah 1 — Buat Komponen Tema Mandiri (`src/web/themes/<theme-id>/index.tsx`)
Buat folder dan file `src/web/themes/<theme-id>/index.tsx` (gunakan `kebab-case`, misal `sunset-picnic`).
- **WAJIB** menyediakan `export default ThemeComponent` (`React.FC<ThemeComponentProps>`) karena akan dimuat lewat `React.lazy()`.
- Sertakan `meta: ThemeMeta` dengan `id` persis sama dengan `<theme-id>`. *(Catatan: jangan lakukan static import `meta` dari `./<theme-id>/index.tsx` di `registry.ts` karena akan menggagalkan code-splitting — deklarasikan objek `meta` langsung di `registry.ts` atau pisahkan di `meta.ts` bila perlu.)*

### Langkah 2 — Daftarkan `<theme-id>` ke `THEME_IDS` (`src/shared/theme-contract.ts`)
Buka `src/shared/theme-contract.ts` dan tambahkan `"<theme-id>"` ke array/tuple `THEME_IDS`:
```ts
export const THEME_IDS = [
  "playful-pastel",
  "cozy-coffee",
  "midnight-cinema",
  "pixel-arcade",
  "plushie-cloud",
  "pocket-pet",
  "sunset-picnic", // <- tambahkan ID tema baru di sini
] as const;
```
Langkah ini **wajib** karena backend Worker (Zod schema) memvalidasi field `theme` terhadap `THEME_IDS`.

### Langkah 3 — Daftarkan Lazy Entry di `src/web/themes/registry.ts`
Buka `src/web/themes/registry.ts`, lalu tambahkan metadata `ThemeMeta` dan komponen memakai **`React.lazy(() => import("./<theme-id>"))`** (**DILARANG** memakai static `import` komponen tema agar tiap tema ter-*code-split* oleh Vite saat `/d/:slug` dibuka):
```ts
import React from "react";
import type { ThemeDefinition, ThemeId } from "../../shared/theme-contract";

export const THEME_REGISTRY: Record<ThemeId, ThemeDefinition> = {
  // ...tema lain tetap utuh (jangan ubah ID lama)
  "sunset-picnic": {
    meta: {
      id: "sunset-picnic",
      name: "Sunset Picnic",
      tagline: "Hangat, santai, bernuansa senja",
      description: "Cocok untuk piknik sore atau jalan santai akhir pekan.",
      moodTags: ["warm", "outdoor", "romantic"],
      previewColors: ["#FFF7ED", "#EA580C", "#431407"],
      supportsPlayfulNo: true,
    },
    Component: React.lazy(() => import("./sunset-picnic")),
  },
};
```

### Langkah 4 — Verifikasi & Catat Changelog
1. Jalankan `npm run typecheck` — pastikan **0 error**.
2. Verifikasi tampilan pada mode **preview** (`isPreview={true}`) dan viewport **mobile 375px** (tidak ada horizontal overflow, tombol nyaman ditekan, kontras terbaca).
3. Cek `wc -l CHANGELOG.md` (wajib ≤ 200 baris), lalu tambahkan **1 baris entri terbaru di atas** pada `CHANGELOG.md` sesuai `AGENTS.md`.

---

## 4. Boilerplate Siap Pakai (`src/web/themes/<theme-id>/index.tsx`)

Salin boilerplate berikut sebagai fondasi, lalu kustomisasi palet warna, tipografi, dekorasi, dan transisi sesuai konsep tema yang diminta. Boilerplate ini sudah menangani:
- Tahap **Opener** + tombol Yes & tombol No opsional (termasuk `playfulNoButton` aman untuk `prefers-reduced-motion`).
- Rendering dinamis seluruh **5 `StepType`** (`single`, `multi`, `text`, `datetime`, `rating`), termasuk opsi `single` dengan `allowFreeText: true` (`<input type="text">` di luar `<button>`) dan aturan batas pilihan `min`/`max` pada `multi`.
- Rendering **Safe HTML & ekstraksi link** via `../_safe-html` pada `openerMessage`, `step.description`, `ticketFooter`, dan `option.description` (tautan dirender di luar `<button>`).
- Input `respondentName` saat `config.askRespondentName` bernilai `true`.
- Validasi seluruh field `required`, isian `allowFreeText` yang terpilih, dan batas `min`/`max` pada `multi` via `getStepValidationError` dari `../_utils`.
- State `isSubmitting` & pesan `submitError`.
- Mode **`isPreview`**: tidak memanggil `onSubmit()` nyata, melainkan berpindah ke tampilan tiket simulasi lokal.
- Tampilan **Tiket Hasil** menggunakan `formatAnswerDisplay` saat `isSubmitted` (atau simulasi preview selesai).

```tsx
import React, { useMemo, useState } from "react";
import type {
  InviteStep,
  ThemeComponentProps,
  ThemeDefinition,
  ThemeMeta,
} from "../../../shared/theme-contract";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";
import {
  encodeSingleFreeTextAnswer,
  formatAnswerDisplay,
  getStepValidationError,
  parseSingleAnswer,
} from "../_utils";

export const meta: ThemeMeta = {
  id: "your-theme-id",
  name: "Nama Tema",
  tagline: "Tagline singkat 3-6 kata",
  description: "Deskripsi singkat nuansa dan cocok untuk momen apa.",
  moodTags: ["romantic", "playful"],
  previewColors: ["#FFF5F7", "#F43F5E", "#1F2937"],
  supportsPlayfulNo: true,
};

// Untuk tema berlatar gelap, teruskan { tone: "dark" } ke renderSafeHtml & extractLinksFromSafeHtml.
const SAFE_HTML_OPTS = { tone: "light" as const };

export const ThemeComponent: React.FC<ThemeComponentProps> = ({
  title,
  config,
  answers,
  respondentName,
  onChangeAnswer,
  onChangeRespondentName,
  onSubmit,
  isSubmitting,
  isSubmitted,
  submitError,
  isPreview = false,
}) => {
  const [stage, setStage] = useState<"opener" | "form">("opener");
  const [noAttempts, setNoAttempts] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewSubmitted, setPreviewSubmitted] = useState(false);

  const showTicket = isSubmitted || (isPreview && previewSubmitted);

  // Offset posisi tombol No yang tetap aman di dalam container mobile 375px
  const playfulOffsets = useMemo(
    () => [
      { x: 0, y: 0 },
      { x: 28, y: -14 },
      { x: -32, y: 12 },
      { x: 20, y: 16 },
      { x: -24, y: -12 },
    ],
    [],
  );

  const currentNoOffset =
    config.playfulNoButton && noAttempts > 0
      ? playfulOffsets[noAttempts % playfulOffsets.length]
      : { x: 0, y: 0 };

  const handlePlayfulNo = () => {
    if (config.playfulNoButton) {
      setNoAttempts((prev) => prev + 1);
    }
  };

  const handleToggleMulti = (step: InviteStep, optionId: string) => {
    const current = Array.isArray(answers[step.id]) ? (answers[step.id] as string[]) : [];
    if (current.includes(optionId)) {
      onChangeAnswer(
        step.id,
        current.filter((item) => item !== optionId),
      );
      return;
    }
    if (step.max !== undefined && current.length >= step.max) {
      return;
    }
    onChangeAnswer(step.id, [...current, optionId]);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (config.askRespondentName && respondentName.trim().length === 0) {
      setValidationError("Mohon isi namamu terlebih dahulu.");
      return;
    }

    for (const step of config.steps) {
      const err = getStepValidationError(step, answers);
      if (err) {
        setValidationError(err);
        return;
      }
    }

    if (isPreview) {
      setPreviewSubmitted(true);
      return;
    }

    await onSubmit();
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-rose-50 text-slate-900 antialiased">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-8">
        {isPreview && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">
            Mode Preview — jawaban tidak dikirim ke server
          </div>
        )}

        {showTicket ? (
          <section
            aria-label="Tiket Konfirmasi"
            className="rounded-3xl border border-rose-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
                {title}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {config.ticketTitle || "It's a Date!"}
              </h1>
              {respondentName.trim() && (
                <p className="mt-1 text-sm text-slate-600">Untuk: {respondentName}</p>
              )}
            </div>

            <dl className="divide-y divide-rose-100 rounded-2xl bg-rose-50/60 p-4 text-sm">
              {config.steps.map((step) => (
                <div key={step.id} className="py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-xs font-medium text-slate-500">{step.label}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 [overflow-wrap:anywhere]">
                    {formatAnswerDisplay(step, answers)}
                  </dd>
                </div>
              ))}
            </dl>

            {config.ticketFooter && (
              <div className="mt-4 text-center text-xs text-slate-600 [overflow-wrap:anywhere]">
                {renderSafeHtml(config.ticketFooter, SAFE_HTML_OPTS)}
              </div>
            )}

            {isPreview && (
              <button
                type="button"
                onClick={() => {
                  setPreviewSubmitted(false);
                  setStage("opener");
                }}
                className="mt-5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Ulangi Preview
              </button>
            )}
          </section>
        ) : stage === "opener" ? (
          <section className="rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm">
            {config.openerEmoji && (
              <div className="mb-3 text-4xl" aria-hidden="true">
                {config.openerEmoji}
              </div>
            )}
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
              {title}
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-snug text-slate-900">
              {config.openerTitle}
            </h1>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
              {renderSafeHtml(config.openerMessage, SAFE_HTML_OPTS)}
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setStage("form")}
                className="min-h-[44px] w-full rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                {config.yesLabel || "Yuk, mau!"}
              </button>

              {config.noLabel && (
                <button
                  type="button"
                  onMouseEnter={config.playfulNoButton ? handlePlayfulNo : undefined}
                  onClick={handlePlayfulNo}
                  style={{
                    transform: `translate(${currentNoOffset.x}px, ${currentNoOffset.y}px)`,
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-700 transition-transform motion-reduce:transition-none"
                >
                  {config.noLabel}
                </button>
              )}
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="space-y-5 rounded-3xl border border-rose-200 bg-white p-6 shadow-sm"
          >
            <header className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
                  {title}
                </p>
                <h2 className="text-lg font-bold text-slate-900">{config.openerTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setStage("opener")}
                className="min-h-[44px] rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Kembali
              </button>
            </header>

            {config.askRespondentName && (
              <div className="space-y-1.5">
                <label
                  htmlFor="datein-respondent-name"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Nama kamu <span className="text-rose-600">*</span>
                </label>
                <input
                  id="datein-respondent-name"
                  type="text"
                  value={respondentName}
                  onChange={(e) => onChangeRespondentName(e.target.value)}
                  placeholder="Tulis namamu..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </div>
            )}

            {config.steps.map((step) => {
              const value = answers[step.id];
              const min = step.min ?? 1;
              const max = step.max ?? 5;
              const ratingValues = Array.from(
                { length: Math.max(1, max - min + 1) },
                (_, i) => min + i,
              );

              return (
                <fieldset key={step.id} className="min-w-0 space-y-2">
                  <legend className="text-sm font-semibold text-slate-900">
                    {step.label}
                    {step.required && <span className="ml-1 text-rose-600">*</span>}
                  </legend>
                  {step.description && (
                    <div className="whitespace-pre-line text-xs text-slate-600 [overflow-wrap:anywhere]">
                      {renderSafeHtml(step.description, SAFE_HTML_OPTS)}
                    </div>
                  )}

                  {step.type === "single" && (() => {
                    const parsed = parseSingleAnswer(value);
                    return (
                      <div className="grid grid-cols-1 gap-2">
                        {(step.options ?? []).map((opt) => {
                          const selected = parsed?.optionId === opt.id;
                          const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(
                            opt.description ?? "",
                            SAFE_HTML_OPTS,
                          );
                          const handleSelectSingle = () => {
                            if (opt.allowFreeText) {
                              if (selected) return;
                              onChangeAnswer(step.id, encodeSingleFreeTextAnswer(opt.id, ""));
                              return;
                            }
                            onChangeAnswer(step.id, opt.id);
                          };
                          return (
                            <div key={opt.id} className="min-w-0 space-y-1.5">
                              <button
                                type="button"
                                aria-pressed={selected}
                                onClick={handleSelectSingle}
                                className={`min-h-[44px] w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                                  selected
                                    ? "border-rose-600 bg-rose-50 font-semibold text-rose-900"
                                    : "border-slate-200 bg-white text-slate-800 hover:border-rose-300"
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  {opt.emoji && (
                                    <span aria-hidden="true" className="shrink-0">
                                      {opt.emoji}
                                    </span>
                                  )}
                                  <div className="min-w-0 [overflow-wrap:anywhere]">
                                    <div>{opt.label}</div>
                                    {hasBodyContent && (
                                      <div className="mt-0.5 whitespace-pre-line text-xs font-normal text-slate-500 [overflow-wrap:anywhere]">
                                        {nodesWithoutLinks}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </button>
                              {links.length > 0 && (
                                <div className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 px-3">
                                  {links.map((link, idx) => (
                                    <a
                                      key={idx}
                                      href={link.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[44px] items-center py-2 text-xs font-semibold text-rose-700 underline hover:text-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 [overflow-wrap:anywhere]"
                                    >
                                      {link.label}
                                    </a>
                                  ))}
                                </div>
                              )}
                              {opt.allowFreeText && selected && (
                                <input
                                  type="text"
                                  aria-label={`Isian untuk ${opt.label}`}
                                  placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                                  value={parsed?.freeText ?? ""}
                                  onChange={(e) =>
                                    onChangeAnswer(step.id, encodeSingleFreeTextAnswer(opt.id, e.target.value))
                                  }
                                  className="min-h-[44px] w-full rounded-xl border border-rose-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {step.type === "multi" && (() => {
                    const selectedList = Array.isArray(value) ? (value as string[]) : [];
                    const reachedMax =
                      step.max !== undefined && selectedList.length >= step.max;
                    return (
                      <div className="space-y-2">
                        {(step.min !== undefined || step.max !== undefined) && (
                          <p className="text-xs text-slate-500">
                            {step.min !== undefined && step.max !== undefined
                              ? `Pilih ${step.min}–${step.max} opsi (${selectedList.length}/${step.max})`
                              : step.max !== undefined
                                ? `Maksimal ${step.max} opsi (${selectedList.length}/${step.max})`
                                : `Minimal ${step.min} opsi`}
                          </p>
                        )}
                        <div className="grid grid-cols-1 gap-2">
                          {(step.options ?? []).map((opt) => {
                            const selected = selectedList.includes(opt.id);
                            const isDisabled = !selected && reachedMax;
                            const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(
                              opt.description ?? "",
                              SAFE_HTML_OPTS,
                            );
                            return (
                              <div key={opt.id} className="min-w-0 space-y-1.5">
                                <button
                                  type="button"
                                  aria-pressed={selected}
                                  disabled={isDisabled}
                                  onClick={() => handleToggleMulti(step, opt.id)}
                                  className={`min-h-[44px] w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                    selected
                                      ? "border-rose-600 bg-rose-50 font-semibold text-rose-900"
                                      : "border-slate-200 bg-white text-slate-800 hover:border-rose-300"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="flex min-w-0 items-center gap-2">
                                      {opt.emoji && (
                                        <span aria-hidden="true" className="shrink-0">
                                          {opt.emoji}
                                        </span>
                                      )}
                                      <span className="min-w-0 [overflow-wrap:anywhere]">
                                        <span className="block">{opt.label}</span>
                                        {hasBodyContent && (
                                          <span className="mt-0.5 block whitespace-pre-line text-xs font-normal text-slate-500 [overflow-wrap:anywhere]">
                                            {nodesWithoutLinks}
                                          </span>
                                        )}
                                      </span>
                                    </span>
                                    <span className="shrink-0 text-xs">
                                      {selected ? "Dipilih" : "Pilih"}
                                    </span>
                                  </div>
                                </button>
                                {links.length > 0 && (
                                  <div className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 px-3">
                                    {links.map((link, idx) => (
                                      <a
                                        key={idx}
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex min-h-[44px] items-center py-2 text-xs font-semibold text-rose-700 underline hover:text-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 [overflow-wrap:anywhere]"
                                      >
                                        {link.label}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {step.type === "text" && (
                    <textarea
                      rows={3}
                      value={typeof value === "string" ? value : ""}
                      onChange={(e) => onChangeAnswer(step.id, e.target.value)}
                      placeholder={step.placeholder || "Tulis jawabanmu..."}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  )}

                  {step.type === "datetime" && (
                    <input
                      type="datetime-local"
                      value={typeof value === "string" ? value : ""}
                      onChange={(e) => onChangeAnswer(step.id, e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  )}

                  {step.type === "rating" && (
                    <div className="flex flex-wrap gap-2">
                      {ratingValues.map((num) => {
                        const selected = value === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChangeAnswer(step.id, num)}
                            className={`min-h-[44px] min-w-[44px] rounded-xl border px-3 text-sm font-semibold transition ${
                              selected
                                ? "border-rose-600 bg-rose-600 text-white"
                                : "border-slate-200 bg-white text-slate-800 hover:border-rose-300"
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              );
            })}

            {(validationError || submitError) && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {validationError || submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] w-full rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Mengirim..." : "Kirim Jawaban"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const themeDefinition: ThemeDefinition = {
  meta,
  Component: ThemeComponent,
};

export default ThemeComponent;
```

---

## 5. Guardrails Desain, Isolasi CSS, & Aksesibilitas

1. **Mobile-First (`375px`+)**:
   - Desain mulai dari lebar `375px` tanpa scroll horizontal (`overflow-x-hidden` pada root wrapper tema).
   - Semua tombol & pilihan interaktif wajib punya area sentuh minimal `44px` (`min-h-[44px]`).
2. **Isolasi CSS Ketat**:
   - Gunakan **Tailwind v4 utilities** atau class/CSS yang sepenuhnya di-scope ke wrapper tema.
   - **DILARANG** memodifikasi global `html`, `body`, `:root`, atau stylesheet utama aplikasi karena tema juga dirender di dalam panel preview Builder.
3. **Aksesibilitas & Kontras**:
   - Pastikan rasio kontras teks memenuhi standar WCAG AA (minimal 4.5:1 untuk teks biasa, 3:1 untuk teks besar).
   - Sediakan `focus-visible` ring yang jelas, gunakan elemen semantik (`<button>`, `<label>`, `<fieldset>`, `role="alert"`), serta dukung navigasi keyboard.
4. **Dukungan `prefers-reduced-motion`**:
   - Setiap animasi/transisi dekoratif atau pergerakan `playfulNoButton` wajib menghormati `prefers-reduced-motion` (gunakan `motion-reduce:transition-none`, `motion-reduce:animate-none`, atau matikan gerak berlebih).
5. **100% Dinamis dari `config.steps` (Anti-Hardcode)**:
   - **DILARANG** melakukan hardcode opsi date (seperti daftar daerah, pilihan makanan, aktivitas, atau jam tertentu).
   - Seluruh pertanyaan, opsi, label tombol, dan isi tiket wajib dibaca secara dinamis dari `config` (`config.steps`, `config.openerTitle`, `config.ticketTitle`, dll.) dan `answers`.
   - Hormati `isPreview`: jangan pernah melakukan `fetch` atau memanggil `onSubmit()` nyata saat `isPreview === true`.
6. **Wajib Safe HTML & Anti Nested `<a>` dalam `<button>` (`../_safe-html`)**:
   - Selalu render `config.openerMessage`, `step.description`, dan `config.ticketFooter` menggunakan `renderSafeHtml(...)` dari `../_safe-html` (dilarang merender HTML mentah lewat `dangerouslySetInnerHTML`, dan jangan render plain string tanpa `renderSafeHtml` agar tag HTML aman & tautan Google Maps/URL tetap aktif).
   - Untuk `option.description` pada step `single` dan `multi`, wajib pakai `extractLinksFromSafeHtml(...)` dan render elemen `<a>` **di luar `<button>`** agar tidak terjadi nested interactive element (`<a>` di dalam `<button>`).
   - Untuk tema dengan latar gelap, wajib sertakan `{ tone: "dark" }` (atau custom class kontras tinggi) pada `renderSafeHtml` dan `extractLinksFromSafeHtml`.
7. **Wajib Dukung Free Text pada Pilihan Tunggal (`allowFreeText`) & Helper `../_utils`**:
   - Gunakan `parseSingleAnswer`, `encodeSingleFreeTextAnswer`, `getStepValidationError`, dan `formatAnswerDisplay` dari `../_utils` (hindari duplikasi helper lokal yang mengabaikan format free-text).
   - Untuk setiap opsi `single` dengan `opt.allowFreeText === true`, wajib merender `<input type="text">` **di luar `<button>`** saat opsi tersebut terpilih, dengan nilai `parsed?.freeText ?? ""`, `placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}`, dan pembaruan via `encodeSingleFreeTextAnswer(opt.id, e.target.value)`.
   - Gunakan `min-w-0` pada `<fieldset>` dan pembungkus kartu opsi serta `[overflow-wrap:anywhere]` pada teks/tautan panjang agar tidak meluber di viewport `375px`.
