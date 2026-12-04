import React, { useEffect, useMemo, useRef, useState } from "react";
import type { InviteStep, ThemeComponentProps, ThemeDefinition, ThemeMeta } from "../../../shared/theme-contract";
import type { AnswersMap } from "../../../shared/theme-contract";
import {
  encodeSingleFreeTextAnswer,
  fireConfetti,
  formatAnswerDisplay,
  getProgressPercent,
  getStepValidationError,
  parseSingleAnswer,
} from "../_utils";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";

const NO_OFFSETS = [{ x: 0, y: 0 }, { x: 9, y: -7 }, { x: -9, y: 7 }, { x: 7, y: 5 }, { x: -6, y: -5 }];
export const meta: ThemeMeta = { id: "cozy-coffee", name: "Cozy Coffee", tagline: "Undangan hangat ala kafe", description: "Kertas struk dan nuansa kedai kopi untuk rencana yang nyaman.", moodTags: ["cozy", "cafe", "warm"], previewColors: ["#FAF6F0", "#9A5B2F", "#2C1E18"], supportsPlayfulNo: true };

function CoffeeCupMascot({ happy, onTap }: { happy: boolean; onTap: () => void }) {
  return <button type="button" onClick={onTap} aria-label="Sentuh cangkir untuk kejutan kecil" className="relative mx-auto block min-h-[44px] w-36 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] active:scale-[0.98] motion-reduce:transition-none">
    <svg viewBox="0 0 160 150" role="img" aria-label={happy ? "Cangkir kopi bersorak" : "Cangkir kopi dengan latte art kucing"} className="mx-auto h-32 w-36">
      <g fill="none" stroke="#9A5B2F" strokeWidth="4" strokeLinecap="round"><path className="datein-cc-steam datein-cc-steam-one" d="M53 47c-8-9 8-12 0-22"/><path className="datein-cc-steam datein-cc-steam-two" d="M79 43c-8-9 8-12 0-22"/><path className="datein-cc-steam datein-cc-steam-three" d="M105 47c-8-9 8-12 0-22"/></g>
      <path d="M37 56h79l-8 67q-2 12-13 12H58q-11 0-13-12z" fill="#fffaf3" stroke="#6e3f1e" strokeWidth="4"/><path d="M116 70h12q20 0 16 19-3 15-21 15" fill="none" stroke="#6e3f1e" strokeWidth="7" strokeLinecap="round"/><path d="M37 57h79" stroke="#9a5b2f" strokeWidth="5"/><ellipse cx="77" cy="70" rx="28" ry="11" fill="#b7794b"/><path d="M64 70l-8-8 12 1 9 7 9-7 12-1-8 8 8 7-13-1-8-6-8 6-13 1z" fill="#fff4e6"/><circle cx="70" cy="71" r="1.8" fill="#2c1e18"/><circle cx="84" cy="71" r="1.8" fill="#2c1e18"/><path d={happy ? "M72 77q5 6 10 0" : "M73 78q4 4 8 0"} fill="none" stroke="#2c1e18" strokeWidth="2" strokeLinecap="round"/>
      {happy && <path d="M123 39c0-7 9-8 11-1 3-7 12-6 12 1 0 7-12 14-12 14s-11-7-11-14" fill="#d97706"/>}
    </svg>
  </button>;
}

function StepField({ step, answers, onChange }: { step: InviteStep; answers: AnswersMap; onChange: (id: string, val: string | string[] | number) => void }) {
  const val = answers[step.id]; const selectedList = Array.isArray(val) ? val as string[] : []; const ratingMin = step.min ?? 1; const ratingMax = step.max ?? 5; const reachedMax = step.max !== undefined && selectedList.length >= step.max;
  const toggle = (id: string) => { if (selectedList.includes(id)) onChange(step.id, selectedList.filter(x => x !== id)); else if (!reachedMax) onChange(step.id, [...selectedList, id]); };
  const base = (selected: boolean) => `min-h-[44px] w-full border px-4 py-3 text-left text-sm transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] motion-reduce:transition-none ${selected ? "border-[#9A5B2F] bg-[#9A5B2F] font-semibold text-[#FAF6F0] datein-cc-choice" : "border-[#C4916A]/50 bg-[#FAF6F0] text-[#2C1E18] hover:border-[#9A5B2F] hover:bg-[#F3EAE0]"}`;
  if (step.type === "single" || step.type === "multi") {
    const isSingle = step.type === "single";
    const parsed = isSingle ? parseSingleAnswer(val) : null;
    return (
      <div className="space-y-2">
        {!isSingle && (step.min !== undefined || step.max !== undefined) && (
          <p className="text-xs text-[#6E3F1E]">
            {step.min !== undefined && step.max !== undefined
              ? `Pilih ${step.min}–${step.max} pilihan (${selectedList.length}/${step.max})`
              : step.max !== undefined
                ? `Maks. ${step.max} pilihan (${selectedList.length}/${step.max})`
                : `Min. ${step.min} pilihan`}
          </p>
        )}
        <div className="flex flex-col divide-y divide-[#C4916A]/30 overflow-hidden rounded-sm border border-[#C4916A]/50">
          {(step.options ?? []).map((opt) => {
            const selected = isSingle ? parsed?.optionId === opt.id : selectedList.includes(opt.id);
            const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(opt.description ?? "");
            const showFreeText = isSingle && Boolean(opt.allowFreeText) && selected;

            const handleClick = () => {
              if (!isSingle) {
                toggle(opt.id);
                return;
              }
              if (opt.allowFreeText) {
                if (selected) return;
                onChange(step.id, encodeSingleFreeTextAnswer(opt.id, ""));
                return;
              }
              onChange(step.id, opt.id);
            };

            return (
              <div key={opt.id} className="min-w-0 bg-[#FAF6F0]">
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={!isSingle && !selected && reachedMax}
                  onClick={handleClick}
                  className={`${base(selected)} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.emoji && <span aria-hidden="true" className="shrink-0">{opt.emoji}</span>}
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        <span className="block">{opt.label}</span>
                        {hasBodyContent && (
                          <span
                            className={`mt-0.5 block whitespace-pre-line text-xs font-normal [overflow-wrap:anywhere] ${
                              selected ? "text-[#FAF6F0]" : "text-[#5C3D2A]"
                            }`}
                          >
                            {nodesWithoutLinks}
                          </span>
                        )}
                      </span>
                    </span>
                    {!isSingle && <span aria-hidden="true" className="shrink-0">{selected ? "✓" : "+"}</span>}
                  </span>
                </button>
                {links.length > 0 && (
                  <div className="flex flex-col divide-y divide-[#C4916A]/20 border-t border-[#C4916A]/30 bg-[#FAF6F0]">
                    {links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] w-full items-center px-4 py-2 text-xs font-bold text-[#6B3518] underline hover:text-[#2C1E18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] [overflow-wrap:anywhere]"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                )}
                {showFreeText && (
                  <div className="border-t border-[#C4916A]/40 bg-[#FAF6F0] px-4 py-2.5">
                    <input
                      type="text"
                      aria-label={`Isian untuk ${opt.label}`}
                      placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                      value={parsed?.freeText ?? ""}
                      onChange={(e) => onChange(step.id, encodeSingleFreeTextAnswer(opt.id, e.target.value))}
                      className="min-h-[44px] w-full border border-[#C4916A]/60 bg-[#FAF6F0] px-3 py-2 text-sm text-[#2C1E18] placeholder:text-[#5C3D2A] focus:border-[#9A5B2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  if (step.type === "text") return <textarea aria-label={step.label} rows={3} value={typeof val === "string" ? val : ""} onChange={e => onChange(step.id, e.target.value)} placeholder={step.placeholder ?? "Ceritakan di sini..."} className="w-full border border-[#C4916A]/50 bg-[#FAF6F0] px-4 py-3 text-sm text-[#2C1E18] placeholder:text-[#5C3D2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518]"/>;
  if (step.type === "datetime") return <input aria-label={step.label} type="datetime-local" value={typeof val === "string" ? val : ""} onChange={e => onChange(step.id, e.target.value)} className="min-h-[44px] w-full border border-[#C4916A]/50 bg-[#FAF6F0] px-4 py-2.5 text-sm text-[#2C1E18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518]"/>;
  if (step.type === "rating") return <div className="flex flex-wrap gap-2">{Array.from({ length: ratingMax - ratingMin + 1 }, (_, i) => ratingMin + i).map(n => <button key={n} type="button" aria-pressed={val === n} onClick={() => onChange(step.id, n)} className={`min-h-[44px] min-w-[44px] border px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] ${val === n ? "border-[#9A5B2F] bg-[#9A5B2F] text-white" : "border-[#C4916A]/50 bg-[#FAF6F0] text-[#2C1E18]"}`}>{n}</button>)}</div>;
  return null;
}

const ThemeComponent: React.FC<ThemeComponentProps> = ({ slug, title, config, answers, respondentName, onChangeAnswer, onChangeRespondentName, onSubmit, isSubmitting, isSubmitted, submitError, isPreview = false }) => {
  const [stage, setStage] = useState<"opener" | "form">("opener"); const [noAttempts, setNoAttempts] = useState(0); const [taps, setTaps] = useState(0); const [validationError, setValidationError] = useState<string | null>(null); const [previewSubmitted, setPreviewSubmitted] = useState(false); const firedRef = useRef(false);
  const showTicket = isSubmitted || (isPreview && previewSubmitted); const offset = useMemo(() => NO_OFFSETS[noAttempts % NO_OFFSETS.length], [noAttempts]);
  useEffect(() => { if (showTicket && !firedRef.current) { fireConfetti({ colors: ["#9A5B2F", "#D97706", "#FDE68A", "#F59E0B"], particleCount: 90 }); firedRef.current = true; } if (!showTicket) firedRef.current = false; }, [showTicket]);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setValidationError(null); if (config.askRespondentName && !respondentName.trim()) { setValidationError("Mohon isi namamu terlebih dahulu."); return; } for (const step of config.steps) { const error = getStepValidationError(step, answers); if (error) { setValidationError(error); return; } } if (isPreview) { setPreviewSubmitted(true); return; } await onSubmit(); };
  const style = <style>{`@keyframes datein-cc-steam{0%{opacity:0;transform:translateY(8px) translateX(0)}35%{opacity:.8}100%{opacity:0;transform:translateY(-15px) translateX(5px)}}@keyframes datein-cc-shimmer{0%,100%{background-position:0 0}50%{background-position:100% 0}}@keyframes datein-cc-receipt{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:translateY(0)}}@keyframes datein-cc-stamp{0%{opacity:0;transform:rotate(-16deg) scale(1.8)}70%{opacity:1;transform:rotate(-8deg) scale(.92)}100%{opacity:1;transform:rotate(-8deg) scale(1)}}@keyframes datein-cc-choice{0%{transform:scale(.98)}55%{transform:scale(1.012)}100%{transform:scale(1)}}@media(prefers-reduced-motion:reduce){.datein-cc-steam,.datein-cc-choice,.datein-cc-receipt,.datein-cc-stamp,.datein-cc-shimmer{animation:none!important;transition:none!important}}`}</style>;
  const mascot = <div className="mb-2"><CoffeeCupMascot happy={showTicket} onTap={() => setTaps(n => n + 1)}/>{taps > 0 && <p key={taps} aria-live="polite" className="text-center text-sm font-bold text-[#9A5B2F]">+♥</p>}{noAttempts > 0 && !showTicket && <p aria-live="polite" className="mx-auto mt-1 w-fit border border-[#C4916A]/50 bg-[#FAF6F0] px-3 py-1.5 text-xs font-semibold text-[#6E3F1E]">{noAttempts % 2 ? "Kopi keburu dingin nih ☕" : "Coba tombol satunya yuk!"}</p>}</div>;
  if (showTicket) return <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF6F0] px-4 py-10"><div className="datein-cc-shimmer pointer-events-none absolute inset-x-0 top-0 h-36 motion-reduce:animate-none" aria-hidden="true" style={{ background: "linear-gradient(110deg, transparent, rgba(217,119,6,.08), transparent)", backgroundSize: "200% 100%", animation: "datein-cc-shimmer 7s ease-in-out infinite" }}/>{style}<div className="relative mx-auto max-w-md"><section key="receipt" className="datein-cc-receipt border border-[#C4916A]/50 bg-[#FAF6F0] shadow-sm motion-reduce:animate-none"><div className="border-b border-dashed border-[#C4916A]/60 px-5 py-4 text-center">{mascot}<p className="font-serif text-xs uppercase tracking-[0.2em] text-[#6E3F1E]">{title}</p><h1 className="mt-1 font-serif text-xl font-bold text-[#2C1E18]">{config.ticketTitle ?? "Pesanan Dikonfirmasi!"}</h1>{respondentName.trim() && <p className="mt-1 text-xs text-[#5C3D2A]">atas nama: {respondentName}</p>}<span className="datein-cc-stamp mt-3 inline-block rotate-[-8deg] border-2 border-[#8B3F2B] px-3 py-1 text-xs font-black tracking-wider text-[#8B3F2B] motion-reduce:animate-none" style={{ animation: "datein-cc-stamp .55s cubic-bezier(.2,.8,.3,1) both" }}>CONFIRMED ♥</span></div><div className="border-b border-dashed border-[#C4916A]/60 px-5 py-3"><div className="flex justify-between text-xs text-[#6E3F1E]"><span>NO. PESANAN</span><span className="font-mono font-semibold text-[#2C1E18]">#{slug.toUpperCase().replace(/-/g, "").slice(-6)}</span></div></div><dl className="divide-y divide-[#C4916A]/30 px-5">{config.steps.map(step => <div key={step.id} className="py-3"><dt className="text-[11px] uppercase text-[#6E3F1E]">{step.label}</dt><dd className="mt-0.5 text-sm font-semibold text-[#2C1E18] [overflow-wrap:anywhere]">{formatAnswerDisplay(step, answers)}</dd></div>)}</dl><div className="border-t border-dashed border-[#C4916A]/60 px-5 py-4 text-center">{config.ticketFooter && <div className="mb-2 text-xs text-[#5C3D2A] [overflow-wrap:anywhere]">{renderSafeHtml(config.ticketFooter)}</div>}<p className="font-mono text-[10px] uppercase tracking-widest text-[#5C3D2A]">datein · {slug}</p></div></section>{isPreview && <button type="button" onClick={() => { setPreviewSubmitted(false); setStage("opener"); setNoAttempts(0); }} className="mt-4 min-h-[44px] w-full border border-[#C4916A]/50 bg-[#FAF6F0] px-4 py-2.5 text-sm text-[#6E3F1E] hover:bg-[#F3EAE0] focus-visible:outline-2 focus-visible:outline-[#6B3518]">Ulangi Preview</button>}</div></div>;
  if (stage === "opener") return <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF6F0] px-4 py-10"><div className="datein-cc-shimmer pointer-events-none absolute inset-x-0 top-0 h-36 motion-reduce:animate-none" aria-hidden="true" style={{ background: "linear-gradient(110deg, transparent, rgba(217,119,6,.08), transparent)", backgroundSize: "200% 100%", animation: "datein-cc-shimmer 7s ease-in-out infinite" }}/>{style}<div className="relative mx-auto max-w-md">{isPreview && <div className="mb-4 border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">Mode Preview: jawaban tidak dikirim</div>}<section key="opener" className="datein-cc-receipt border border-dashed border-[#C4916A]/70 bg-[#FAF6F0] p-6 text-center shadow-sm motion-reduce:animate-none">{mascot}<p className="text-xs uppercase tracking-[0.18em] text-[#6E3F1E]">{title}</p>{config.openerEmoji && <div className="mt-2 text-4xl" aria-hidden="true">{config.openerEmoji}</div>}<h1 className="mt-3 font-serif text-2xl font-bold leading-snug text-[#2C1E18]">{config.openerTitle}</h1><div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#4B3327] [overflow-wrap:anywhere]">{renderSafeHtml(config.openerMessage)}</div><div className="mt-6 flex flex-col gap-3"><button type="button" onClick={() => setStage("form")} className="min-h-[44px] w-full border border-[#2C1E18] bg-[#2C1E18] px-5 py-3 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#3D2B23] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] motion-reduce:transition-none">{config.yesLabel ?? "Ya, saya mau"}</button>{config.noLabel && <button type="button" onMouseEnter={config.playfulNoButton ? () => setNoAttempts(n => n + 1) : undefined} onClick={() => config.playfulNoButton && setNoAttempts(n => n + 1)} style={config.playfulNoButton && noAttempts ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined} className="min-h-[44px] w-full border border-[#C4916A]/50 bg-[#F3EAE0] px-5 py-3 text-sm font-medium text-[#5C3D2A] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] motion-reduce:transition-none">{config.noLabel}</button>}</div></section></div></div>;
  const progress = getProgressPercent(config.steps, answers);
  return <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF6F0] px-4 py-10"><div className="datein-cc-shimmer pointer-events-none absolute inset-x-0 top-0 h-36 motion-reduce:animate-none" aria-hidden="true" style={{ background: "linear-gradient(110deg, transparent, rgba(217,119,6,.08), transparent)", backgroundSize: "200% 100%", animation: "datein-cc-shimmer 7s ease-in-out infinite" }}/>{style}<div className="relative mx-auto max-w-md">{isPreview && <div className="mb-4 border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">Mode Preview: jawaban tidak dikirim</div>}<form key="form" onSubmit={submit} noValidate className="datein-cc-receipt space-y-5 border border-dashed border-[#C4916A]/70 bg-[#FAF6F0] p-6 shadow-sm motion-reduce:animate-none"><header className="flex items-center justify-between gap-2"><div><p className="text-xs uppercase tracking-[0.15em] text-[#6E3F1E]">{title}</p><h2 className="font-serif text-lg font-bold text-[#2C1E18]">{config.openerTitle}</h2></div><button type="button" onClick={() => setStage("opener")} className="min-h-[44px] px-3 text-xs font-medium text-[#6E3F1E] hover:bg-[#F3EAE0] focus-visible:outline-2 focus-visible:outline-[#6B3518]">Kembali</button></header><div><div className="mb-1 flex justify-between text-xs font-medium text-[#4B3327]"><span>Menyeduh rencana...</span><span>{progress}%</span></div><div className="h-2 overflow-hidden bg-[#E8D7C7]"><div className="h-full bg-[#9A5B2F] transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }}/></div></div>{config.askRespondentName && <div className="space-y-1.5"><label htmlFor="cc-name" className="block text-sm font-semibold text-[#2C1E18]">Nama kamu <span className="text-[#6E3F1E]">*</span></label><input id="cc-name" type="text" value={respondentName} onChange={e => onChangeRespondentName(e.target.value)} placeholder="Nama kamu..." className="min-h-[44px] w-full border border-[#C4916A]/50 bg-[#FAF6F0] px-4 py-2.5 text-sm text-[#2C1E18] placeholder:text-[#5C3D2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518]"/></div>}{config.steps.map(step => <fieldset key={step.id} className="min-w-0 space-y-2"><legend className="text-sm font-semibold text-[#2C1E18] [overflow-wrap:anywhere]">{step.label}{step.required && <span className="ml-1 text-[#6E3F1E]">*</span>}</legend>{step.description && <div className="whitespace-pre-line text-xs text-[#4B3327] [overflow-wrap:anywhere]">{renderSafeHtml(step.description)}</div>}<StepField step={step} answers={answers} onChange={onChangeAnswer}/></fieldset>)}{(validationError || submitError) && <div role="alert" className="border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">{validationError ?? submitError}</div>}<button type="submit" disabled={isSubmitting} className="min-h-[44px] w-full border border-[#2C1E18] bg-[#2C1E18] px-5 py-3 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#3D2B23] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3518] motion-reduce:transition-none">{isSubmitting ? "Mengirim pesanan..." : "Konfirmasi Pesanan"}</button></form></div></div>;
};

export const themeDefinition: ThemeDefinition = { meta, Component: ThemeComponent };
export default ThemeComponent;
