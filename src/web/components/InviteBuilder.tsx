import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Trash2, ChevronUp, ChevronDown, Eye, PenLine,
  Link as LinkIcon, ToggleLeft, ToggleRight,
} from "lucide-react";
import type {
  InviteConfig, InviteStep, StepOption, StepType, ThemeId, AnswersMap,
} from "../../shared/theme-contract";
import { THEME_LIST, DEFAULT_THEME_ID } from "../themes/registry";
import { createEmptyStep, slugify, PRESETS } from "../lib/presets";
import type { ApiInviteDetail } from "../lib/api";
import ThemeRenderer from "./ThemeRenderer";

interface FormState { slug: string; title: string; theme: ThemeId; isActive: boolean; config: InviteConfig; }
export interface InviteBuilderProps {
  mode: "create" | "edit";
  initialData?: ApiInviteDetail;
  onSubmit: (data: { slug: string; title: string; theme: string; config: InviteConfig; isActive: boolean }) => Promise<void>;
  isSaving: boolean;
  saveError?: string | null;
}
const STEP_TYPE_LABELS: Record<StepType, string> = { single: "Pilihan Tunggal", multi: "Pilihan Ganda", text: "Teks Bebas", datetime: "Tanggal & Waktu", rating: "Penilaian" };
const STEP_TYPE_COLORS: Record<StepType, string> = { single: "bg-indigo-100 text-indigo-700", multi: "bg-purple-100 text-purple-700", text: "bg-emerald-100 text-emerald-700", datetime: "bg-amber-100 text-amber-700", rating: "bg-rose-100 text-rose-700" };
const STEP_TYPES: StepType[] = ["single", "multi", "text", "datetime", "rating"];
function defaultConfig(): InviteConfig { return { openerTitle: "", openerMessage: "", openerEmoji: "💌", yesLabel: "Yuk, mau!", noLabel: "Belum bisa", playfulNoButton: false, askRespondentName: true, ticketTitle: "", ticketFooter: "", steps: [] }; }

function OptionRow({
  opt,
  onChange,
  onDelete,
  allowFreeTextToggle,
}: {
  opt: StepOption;
  onChange: (updated: StepOption) => void;
  onDelete: () => void;
  allowFreeTextToggle?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Emoji
          <input
            id={`option-emoji-${opt.id}`}
            type="text"
            value={opt.emoji ?? ""}
            onChange={(e) => onChange({ ...opt, emoji: e.target.value })}
            placeholder="😊"
            maxLength={4}
            className="w-14 rounded-lg border border-slate-200 px-2 py-2 text-center text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
          Label opsi
          <input
            id={`option-label-${opt.id}`}
            type="text"
            value={opt.label}
            onChange={(e) => onChange({ ...opt, label: e.target.value })}
            placeholder="Label opsi *"
            className="min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
          Deskripsi
          <input
            id={`option-description-${opt.id}`}
            type="text"
            value={opt.description ?? ""}
            onChange={(e) => onChange({ ...opt, description: e.target.value })}
            placeholder="Deskripsi (opsional)"
            className="min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          />
        </label>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Hapus opsi"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
      {(allowFreeTextToggle || opt.allowFreeText) && (
        <div className="flex flex-col gap-2 pl-1 sm:flex-row sm:items-end sm:gap-3">
          {allowFreeTextToggle && (
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
              <input
                id={`option-freetext-${opt.id}`}
                type="checkbox"
                checked={opt.allowFreeText ?? false}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onChange({
                    ...opt,
                    allowFreeText: checked,
                    freeTextPlaceholder: checked ? opt.freeTextPlaceholder : undefined,
                  });
                }}
                className="h-4 w-4 rounded border-slate-300 accent-rose-500"
              />
              Opsi free text
            </label>
          )}
          {opt.allowFreeText && (
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
              Placeholder isian teks (opsional)
              <input
                id={`option-freetext-placeholder-${opt.id}`}
                type="text"
                value={opt.freeTextPlaceholder ?? ""}
                onChange={(e) => onChange({ ...opt, freeTextPlaceholder: e.target.value })}
                placeholder="Tulis jawabanmu di sini..."
                className="min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              />
            </label>
          )}
        </div>
      )}
    </div>
  );
}

function StepCard({ step, index, total, onUpdate, onDelete, onMoveUp, onMoveDown }: { step: InviteStep; index: number; total: number; onUpdate: (s: InviteStep) => void; onDelete: () => void; onMoveUp: () => void; onMoveDown: () => void }) {
  const hasOptions = step.type === "single" || step.type === "multi";
  const hasMinMax = step.type === "multi" || step.type === "rating";
  const updateOpt = (i: number, opt: StepOption) => { const opts = [...(step.options ?? [])]; opts[i] = opt; onUpdate({ ...step, options: opts }); };
  const deleteOpt = (i: number) => { const opts = [...(step.options ?? [])]; opts.splice(i, 1); onUpdate({ ...step, options: opts }); };
  const addOpt = () => onUpdate({ ...step, options: [...(step.options ?? []), { id: crypto.randomUUID(), label: "", emoji: "" }] });
  const addFreeTextOpt = () =>
    onUpdate({
      ...step,
      options: [
        ...(step.options ?? []),
        {
          id: crypto.randomUUID(),
          label: "Lainnya",
          emoji: "✍️",
          allowFreeText: true,
          freeTextPlaceholder: "Tulis jawabanmu di sini...",
        },
      ],
    });
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="mb-3 flex items-center gap-2"><span className="text-xs font-medium text-slate-600">#{index + 1}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STEP_TYPE_COLORS[step.type]}`}>{STEP_TYPE_LABELS[step.type]}</span><div className="ml-auto flex items-center gap-1">
      <button type="button" aria-label={`Pindahkan pertanyaan ${index + 1} ke atas`} disabled={index === 0} onClick={onMoveUp} className="min-h-[44px] min-w-[44px] rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-rose-700"><ChevronUp size={14} aria-hidden="true" /></button>
      <button type="button" aria-label={`Pindahkan pertanyaan ${index + 1} ke bawah`} disabled={index === total - 1} onClick={onMoveDown} className="min-h-[44px] min-w-[44px] rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-rose-700"><ChevronDown size={14} aria-hidden="true" /></button>
      <button type="button" aria-label={`Hapus pertanyaan ${index + 1}`} onClick={onDelete} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700"><Trash2 size={14} aria-hidden="true" /></button>
    </div></div>
    <div className="space-y-2.5">
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">Label pertanyaan<input id={`step-label-${step.id}`} type="text" value={step.label} onChange={(e) => onUpdate({ ...step, label: e.target.value })} placeholder="Label pertanyaan *" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">Deskripsi pertanyaan<input id={`step-description-${step.id}`} type="text" value={step.description ?? ""} onChange={(e) => onUpdate({ ...step, description: e.target.value })} placeholder="Deskripsi (opsional)" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>
      {(step.type === "text" || step.type === "datetime") && <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">Placeholder (opsional)<input id={`step-placeholder-${step.id}`} type="text" value={step.placeholder ?? ""} onChange={(e) => onUpdate({ ...step, placeholder: e.target.value })} placeholder="Contoh placeholder" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>}
      {hasMinMax && <div className="flex gap-3"><label className="flex flex-1 flex-col gap-1"><span className="text-xs font-medium text-slate-700">{step.type === "multi" ? "Min pilihan" : "Nilai min"}</span><input type="number" min={0} value={step.min ?? 1} onChange={(e) => onUpdate({ ...step, min: Number(e.target.value) })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label><label className="flex flex-1 flex-col gap-1"><span className="text-xs font-medium text-slate-700">{step.type === "multi" ? "Max pilihan" : "Nilai max"}</span><input type="number" min={1} value={step.max ?? (step.type === "rating" ? 5 : 3)} onChange={(e) => onUpdate({ ...step, max: Number(e.target.value) })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label></div>}
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={step.required ?? false} onChange={(e) => onUpdate({ ...step, required: e.target.checked })} className="h-4 w-4 rounded border-slate-300 accent-rose-500" />Wajib diisi</label>
      {hasOptions && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">Opsi Pilihan</p>
          {(step.options ?? []).length === 0 && <p className="text-xs text-slate-600">Belum ada opsi. Tambahkan di bawah.</p>}
          {(step.options ?? []).map((opt, i) => (
            <OptionRow
              key={opt.id}
              opt={opt}
              allowFreeTextToggle={step.type === "single"}
              onChange={(o) => updateOpt(i, o)}
              onDelete={() => deleteOpt(i)}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addOpt}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-800"
            >
              <Plus size={13} aria-hidden="true" /> Tambah Opsi
            </button>
            {step.type === "single" && (
              <button
                type="button"
                onClick={addFreeTextOpt}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-800"
              >
                <Plus size={13} aria-hidden="true" /> Tambah Opsi Free Text
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  </div>;
}

export default function InviteBuilder({ mode, initialData, onSubmit, isSaving, saveError }: InviteBuilderProps) {
  const slugTouchedRef = useRef(mode === "edit");
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");
  const [previewAnswers, setPreviewAnswers] = useState<AnswersMap>({});
  const [previewName, setPreviewName] = useState("");
  const [form, setForm] = useState<FormState>(() => initialData ? { slug: initialData.slug, title: initialData.title, theme: initialData.theme as ThemeId, isActive: initialData.isActive, config: initialData.config } : { slug: "", title: "", theme: DEFAULT_THEME_ID, isActive: true, config: defaultConfig() });
  const [validationError, setValidationError] = useState<string | null>(null);
  const handleTitleChange = useCallback((title: string) => setForm((f) => { const next = { ...f, title }; if (!slugTouchedRef.current) next.slug = slugify(title); return next; }), []);
  const handleSlugChange = useCallback((slug: string) => { slugTouchedRef.current = true; setForm((f) => ({ ...f, slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "") })); }, []);
  const updateConfig = useCallback(<K extends keyof InviteConfig>(key: K, value: InviteConfig[K]) => setForm((f) => ({ ...f, config: { ...f.config, [key]: value } })), []);
  const addStep = (type: StepType) => setForm((f) => ({ ...f, config: { ...f.config, steps: [...f.config.steps, createEmptyStep(type)] } }));
  const updateStep = (i: number, step: InviteStep) => setForm((f) => { const steps = [...f.config.steps]; steps[i] = step; return { ...f, config: { ...f.config, steps } }; });
  const deleteStep = (i: number) => setForm((f) => ({ ...f, config: { ...f.config, steps: f.config.steps.filter((_, idx) => idx !== i) } }));
  const moveStep = (i: number, dir: -1 | 1) => setForm((f) => { const steps = [...f.config.steps]; const j = i + dir; if (j < 0 || j >= steps.length) return f; [steps[i], steps[j]] = [steps[j], steps[i]]; return { ...f, config: { ...f.config, steps } }; });
  const applyPreset = (presetIdx: number) => { const preset = PRESETS[presetIdx]; if (!preset) return; slugTouchedRef.current = false; setForm({ slug: slugify(preset.config.openerTitle), title: preset.config.openerTitle.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim() || preset.name, theme: preset.themeId, isActive: true, config: preset.config }); setPreviewAnswers({}); setPreviewName(""); };
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setValidationError(null); if (!form.title.trim()) return setValidationError("Judul undangan wajib diisi."); if (!form.slug.trim()) return setValidationError("Slug wajib diisi."); if (form.config.steps.length === 0) return setValidationError("Tambahkan minimal 1 step pertanyaan."); if (!form.config.openerTitle.trim()) return setValidationError("Opener title wajib diisi."); if (!form.config.openerMessage.trim()) return setValidationError("Opener message wajib diisi."); await onSubmit({ slug: form.slug, title: form.title, theme: form.theme, config: form.config, isActive: form.isActive }); };
  const previewConfig: InviteConfig = { ...form.config, openerTitle: form.config.openerTitle || "Judul Undangan", openerMessage: form.config.openerMessage || "Pesan pembuka undangan kamu akan muncul di sini." };
  const EditorPanel = <div className="space-y-6">
    {mode === "create" && <section className="rounded-xl border border-slate-200 bg-white p-4"><p className="mb-3 text-sm font-semibold text-slate-700">Mulai dari Preset</p><div className="flex flex-wrap gap-2">{PRESETS.map((p, i) => <button key={p.name} type="button" onClick={() => applyPreset(i)} className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-800">{p.name}</button>)}</div></section>}
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-800">Identitas & Tema</h3>
      <label className="flex flex-col gap-1.5"><span className="text-sm font-medium text-slate-700">Judul Undangan *</span><input type="text" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="Contoh: Dinner Bareng Aku" maxLength={100} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 focus:ring-2 focus:ring-rose-100" /></label>
      <label className="flex flex-col gap-1.5"><span className="text-sm font-medium text-slate-700">Slug URL *</span><div className="flex items-center rounded-xl border border-slate-200 focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-100"><span className="select-none pl-3 text-sm text-slate-600">/d/</span><input aria-label="Slug URL" type="text" value={form.slug} onChange={(e) => handleSlugChange(e.target.value)} placeholder="slug-unik" className="flex-1 bg-transparent py-2.5 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></div>{form.slug && <p className="flex items-center gap-1 text-xs text-slate-600"><LinkIcon size={11} aria-hidden="true" /><span className="font-mono">/d/{form.slug}</span></p>}</label>
      <div className="flex items-center justify-between gap-3"><span className="text-sm font-medium text-slate-700">Undangan Aktif</span><button type="button" role="switch" aria-checked={form.isActive} aria-label="Aktifkan atau nonaktifkan undangan" onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-800">{form.isActive ? <ToggleRight size={28} aria-hidden="true" /> : <ToggleLeft size={28} aria-hidden="true" className="text-slate-700" />}</button></div>
      <div><p className="mb-2 text-sm font-medium text-slate-700">Tema Visual</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{THEME_LIST.map((meta) => { const selected = form.theme === meta.id; return <button key={meta.id} type="button" onClick={() => setForm((f) => ({ ...f, theme: meta.id as ThemeId }))} className={`rounded-xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-rose-800 ${selected ? "border-rose-400 bg-rose-50 ring-2 ring-rose-200" : "border-slate-200 bg-slate-50 hover:border-rose-200"}`}><div className="mb-2 flex gap-1">{meta.previewColors.map((c) => <span key={c} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: c }} />)}</div><p className="text-xs font-semibold text-slate-800">{meta.name}</p><p className="text-[11px] text-slate-700">{meta.tagline}</p></button>; })}</div></div>
    </section>
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-800">Opener & Tiket</h3><div className="grid grid-cols-[64px_1fr] gap-2"><label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-600">Emoji</span><input type="text" aria-label="Emoji pembuka" value={form.config.openerEmoji ?? ""} onChange={(e) => updateConfig("openerEmoji", e.target.value)} maxLength={4} placeholder="💌" className="rounded-xl border border-slate-200 px-2 py-2.5 text-center text-lg focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label><label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-600">Judul Opener *</span><input type="text" value={form.config.openerTitle} onChange={(e) => updateConfig("openerTitle", e.target.value)} placeholder="Mau kencan bareng aku?" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label></div>
      <label className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-600">Pesan Opener *</span><textarea rows={3} value={form.config.openerMessage} onChange={(e) => updateConfig("openerMessage", e.target.value)} placeholder="Ceritakan undangan kamu di sini..." className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>
      <div className="grid grid-cols-2 gap-2">{([["Label Tombol Iya", "yesLabel", "Yuk, mau!"], ["Label Tombol Tidak", "noLabel", "Belum bisa"]] as const).map(([label, key, placeholder]) => <label key={key} className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-600">{label}</span><input type="text" value={form.config[key] ?? ""} onChange={(e) => updateConfig(key, e.target.value)} placeholder={placeholder} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>)}</div>
      <div className="flex flex-wrap gap-4"><label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.config.playfulNoButton ?? false} onChange={(e) => updateConfig("playfulNoButton", e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-rose-500" />Tombol "Tidak" bergerak</label><label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.config.askRespondentName ?? false} onChange={(e) => updateConfig("askRespondentName", e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-rose-500" />Minta nama responden</label></div>
      <div className="grid grid-cols-2 gap-2">{([["Judul Tiket", "ticketTitle", "It's a Date!"], ["Footer Tiket", "ticketFooter", "Ditunggu ya"]] as const).map(([label, key, placeholder]) => <label key={key} className="flex flex-col gap-1.5"><span className="text-xs font-medium text-slate-600">{label}</span><input type="text" value={form.config[key] ?? ""} onChange={(e) => updateConfig(key, e.target.value)} placeholder={placeholder} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" /></label>)}</div>
    </section>
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-800">Pertanyaan ({form.config.steps.length}/20)</h3>{form.config.steps.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-600">Belum ada pertanyaan. Tambahkan step di bawah.</p>}{form.config.steps.map((step, i) => <StepCard key={step.id} step={step} index={i} total={form.config.steps.length} onUpdate={(s) => updateStep(i, s)} onDelete={() => deleteStep(i)} onMoveUp={() => moveStep(i, -1)} onMoveDown={() => moveStep(i, 1)} />)}{form.config.steps.length < 20 && <div><p className="mb-2 text-xs font-medium text-slate-700">Tambah pertanyaan:</p><div className="flex flex-wrap gap-2">{STEP_TYPES.map((type) => <button key={type} type="button" onClick={() => addStep(type)} className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-rose-800 ${STEP_TYPE_COLORS[type]} border-transparent hover:opacity-80`}><Plus size={12} aria-hidden="true" />{STEP_TYPE_LABELS[type]}</button>)}</div></div>}</section>
    {(validationError || saveError) && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{validationError ?? saveError}</div>}
    <button type="submit" disabled={isSaving} className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-rose-800">{isSaving ? "Menyimpan..." : mode === "create" ? "Buat Undangan" : "Simpan Perubahan"}</button>
  </div>;
  const PreviewPanel = <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"><div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5"><p className="text-xs font-semibold text-slate-700">Preview, 375px</p><button type="button" onClick={() => { setPreviewAnswers({}); setPreviewName(""); }} className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 text-xs font-medium text-rose-700 hover:underline focus-visible:outline-2 focus-visible:outline-rose-800">Reset Preview</button></div><div className="max-h-[700px] overflow-y-auto"><div className="mx-auto w-full max-w-[375px]"><ThemeRenderer themeId={form.theme} slug={form.slug || "preview"} title={form.title || "Judul Undangan"} config={previewConfig} answers={previewAnswers} respondentName={previewName} onChangeAnswer={(id, val) => setPreviewAnswers((a) => ({ ...a, [id]: val }))} onChangeRespondentName={setPreviewName} onSubmit={async () => {}} isSubmitting={false} isSubmitted={false} submitError={null} isPreview={true} /></div></div></div>;
  return <form onSubmit={handleSubmit} noValidate><div className="mb-4 flex rounded-xl border border-slate-200 bg-white p-1 lg:hidden"><button type="button" onClick={() => setActiveTab("editor")} className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${activeTab === "editor" ? "bg-rose-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}><PenLine size={15} aria-hidden="true" />Editor</button><button type="button" onClick={() => setActiveTab("preview")} className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${activeTab === "preview" ? "bg-rose-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}><Eye size={15} aria-hidden="true" />Preview</button></div><div className="lg:hidden">{activeTab === "editor" ? EditorPanel : PreviewPanel}</div><div className="hidden lg:grid lg:grid-cols-[1fr_400px] lg:gap-8"><div>{EditorPanel}</div><div><div className="sticky top-20">{PreviewPanel}</div></div></div></form>;
}
