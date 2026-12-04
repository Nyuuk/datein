import React, { useEffect, useMemo, useRef, useState } from "react";
import type { InviteStep, ThemeComponentProps, ThemeDefinition, ThemeMeta } from "../../../shared/theme-contract";
import type { AnswersMap } from "../../../shared/theme-contract";
import {
  countAnsweredSteps,
  encodeSingleFreeTextAnswer,
  fireConfetti,
  formatAnswerDisplay,
  getProgressPercent,
  getStepValidationError,
  parseSingleAnswer,
} from "../_utils";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";

const NO_OFFSETS = [{ x: 30, y: -14 }, { x: -32, y: 12 }, { x: 22, y: 16 }, { x: -24, y: -12 }, { x: 36, y: 6 }];

export const meta: ThemeMeta = { id: "playful-pastel", name: "Playful Pastel", tagline: "Kertas manis penuh warna", description: "Undangan ceria bernuansa pastel dengan sentuhan keepsake.", moodTags: ["playful", "romantic", "pastel"], previewColors: ["#FFF1F2", "#BE185D", "#1E293B"], supportsPlayfulNo: true };

function PastelBunnyMascot({ mood, onTap }: { mood: "shy" | "worried" | "happy"; onTap: () => void }) {
  return <button type="button" onClick={onTap} aria-label="Sentuh kelinci untuk kejutan kecil" className="relative mx-auto block min-h-[44px] w-32 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none">
    <svg viewBox="0 0 150 150" role="img" aria-label={mood === "happy" ? "Kelinci tersenyum merayakan" : mood === "worried" ? "Kelinci terlihat memelas" : "Kelinci pastel berpita"} className={`mx-auto h-32 w-32 ${mood === "happy" ? "datein-pp-bounce" : ""}`}>
      <g className="datein-pp-ears"><ellipse cx="52" cy="37" rx="15" ry="37" fill="#fff" stroke="#e9a7c1" strokeWidth="3" transform="rotate(-12 52 37)"/><ellipse cx="98" cy="37" rx="15" ry="37" fill="#fff" stroke="#e9a7c1" strokeWidth="3" transform="rotate(12 98 37)"/><ellipse cx="53" cy="38" rx="7" ry="25" fill="#f9a8d4"/><ellipse cx="97" cy="38" rx="7" ry="25" fill="#f9a8d4"/></g>
      <circle cx="75" cy="91" r="48" fill="#fff" stroke="#e9a7c1" strokeWidth="3"/><path d={mood === "happy" ? "M68 99 Q75 111 82 99" : mood === "worried" ? "M68 105 Q75 96 82 105" : "M69 102 Q75 108 81 102"} fill="none" stroke="#71334d" strokeWidth="3" strokeLinecap="round"/><ellipse cx="58" cy="96" rx="9" ry="5" fill="#f9a8d4"/><ellipse cx="92" cy="96" rx="9" ry="5" fill="#f9a8d4"/><ellipse cx="64" cy="83" rx="3" ry="5" fill="#402434"/><ellipse cx="86" cy="83" rx="3" ry="5" fill="#402434"/><path d="M71 91 Q75 86 79 91 Q75 97 71 91" fill="#d95f8b"/><path d="M96 53 Q108 40 119 53 Q108 67 96 53 M108 53 Q94 40 84 53 Q94 67 108 53" fill="#fb7185" stroke="#be185d" strokeWidth="2"/>
      {mood === "happy" && <g fill="#f59e0b"><path d="M20 57l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M126 78l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>}
    </svg>
    <span aria-hidden="true" className="absolute -right-2 -top-1 text-sm">{mood === "happy" ? "♥" : ""}</span>
  </button>;
}

function StepField({ step, answers, onChange }: { step: InviteStep; answers: AnswersMap; onChange: (id: string, val: string | string[] | number) => void }) {
  const val = answers[step.id]; const selectedList = Array.isArray(val) ? val as string[] : []; const ratingMin = step.min ?? 1; const ratingMax = step.max ?? 5; const reachedMax = step.max !== undefined && selectedList.length >= step.max;
  const toggleMulti = (id: string) => { if (selectedList.includes(id)) onChange(step.id, selectedList.filter(x => x !== id)); else if (!reachedMax) onChange(step.id, [...selectedList, id]); };
  const base = (selected: boolean) => `min-h-[44px] w-full rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 motion-reduce:transition-none ${selected ? "border-pink-500 bg-pink-100 text-pink-950 shadow-sm datein-pp-choice" : "border-pink-200 bg-white text-slate-800 hover:border-pink-400 hover:bg-pink-50"}`;
  if (step.type === "single" || step.type === "multi") {
    const isSingle = step.type === "single";
    const parsed = isSingle ? parseSingleAnswer(val) : null;
    return (
      <div className="flex flex-col gap-2">
        {!isSingle && (step.min !== undefined || step.max !== undefined) && (
          <p className="text-xs text-rose-800">
            {step.min !== undefined && step.max !== undefined
              ? `Pilih ${step.min}–${step.max} opsi (${selectedList.length}/${step.max})`
              : step.max !== undefined
                ? `Maks. ${step.max} opsi (${selectedList.length}/${step.max})`
                : `Min. ${step.min} opsi`}
          </p>
        )}
        {(step.options ?? []).map((opt) => {
          const selected = isSingle ? parsed?.optionId === opt.id : selectedList.includes(opt.id);
          const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(opt.description ?? "");
          const showFreeText = isSingle && Boolean(opt.allowFreeText) && selected;
          const hasExtra = links.length > 0 || showFreeText;

          const handleClick = () => {
            if (!isSingle) {
              toggleMulti(opt.id);
              return;
            }
            if (opt.allowFreeText) {
              if (selected) return;
              onChange(step.id, encodeSingleFreeTextAnswer(opt.id, ""));
              return;
            }
            onChange(step.id, opt.id);
          };

          const buttonClass = hasExtra
            ? `min-h-[44px] w-full px-4 py-3 text-left text-sm font-medium transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? "bg-pink-100 text-pink-950 datein-pp-choice" : "bg-white text-slate-800 hover:bg-pink-50"
              }`
            : `${base(selected)} disabled:cursor-not-allowed disabled:opacity-50`;

          return (
            <div
              key={opt.id}
              className={
                hasExtra
                  ? `w-full min-w-0 overflow-hidden rounded-2xl border transition-all ${
                      selected ? "border-pink-500 bg-white shadow-sm" : "border-pink-200 bg-white"
                    }`
                  : "w-full min-w-0"
              }
            >
              <button
                type="button"
                aria-pressed={selected}
                disabled={!isSingle && !selected && reachedMax}
                onClick={handleClick}
                className={buttonClass}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    {opt.emoji && <span aria-hidden="true" className="shrink-0">{opt.emoji}</span>}
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      <span className="block">{opt.label}</span>
                      {hasBodyContent && (
                        <span className="mt-0.5 block whitespace-pre-line text-xs font-normal text-slate-700 [overflow-wrap:anywhere]">
                          {nodesWithoutLinks}
                        </span>
                      )}
                    </span>
                  </span>
                  {!isSingle && <span aria-hidden="true" className="shrink-0">{selected ? "✓" : ""}</span>}
                </span>
              </button>
              {links.length > 0 && (
                <div className="flex flex-col divide-y divide-pink-100 border-t border-pink-200/80 bg-white">
                  {links.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center px-4 py-2 text-xs font-bold text-indigo-800 underline hover:text-pink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 [overflow-wrap:anywhere]"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              )}
              {showFreeText && (
                <div className="border-t border-pink-200 bg-white px-3 py-2.5">
                  <input
                    type="text"
                    aria-label={`Isian untuk ${opt.label}`}
                    placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                    value={parsed?.freeText ?? ""}
                    onChange={(e) => onChange(step.id, encodeSingleFreeTextAnswer(opt.id, e.target.value))}
                    className="min-h-[44px] w-full rounded-xl border border-pink-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-600 focus:border-pink-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  if (step.type === "text") return <textarea aria-label={step.label} rows={3} value={typeof val === "string" ? val : ""} onChange={e => onChange(step.id, e.target.value)} placeholder={step.placeholder ?? "Tulis jawabanmu..."} className="w-full rounded-lg border border-pink-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800"/>;
  if (step.type === "datetime") return <input aria-label={step.label} type="datetime-local" value={typeof val === "string" ? val : ""} onChange={e => onChange(step.id, e.target.value)} className="min-h-[44px] w-full rounded-lg border border-pink-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800"/>;
  if (step.type === "rating") return <div className="flex flex-wrap gap-2">{Array.from({ length: ratingMax - ratingMin + 1 }, (_, i) => ratingMin + i).map(n => <button key={n} type="button" aria-pressed={val === n} onClick={() => onChange(step.id, n)} className={`min-h-[44px] min-w-[44px] rounded-xl border px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 ${val === n ? "border-rose-800 bg-rose-800 text-white" : "border-pink-200 bg-white text-slate-800"}`}>{n}</button>)}</div>;
  return null;
}

const ThemeComponent: React.FC<ThemeComponentProps> = ({ slug, title, config, answers, respondentName, onChangeAnswer, onChangeRespondentName, onSubmit, isSubmitting, isSubmitted, submitError, isPreview = false }) => {
  const [stage, setStage] = useState<"opener" | "form">("opener"); const [noAttempts, setNoAttempts] = useState(0); const [mascotTaps, setMascotTaps] = useState(0); const [validationError, setValidationError] = useState<string | null>(null); const [previewSubmitted, setPreviewSubmitted] = useState(false); const firedRef = useRef(false);
  const showTicket = isSubmitted || (isPreview && previewSubmitted); const noOffset = useMemo(() => noAttempts > 0 ? NO_OFFSETS[(noAttempts - 1) % NO_OFFSETS.length] : { x: 0, y: 0 }, [noAttempts]);
  useEffect(() => { if (showTicket && !firedRef.current) { fireConfetti({ colors: ["#FB7185", "#F9A8D4", "#FDE047", "#C084FC"] }); firedRef.current = true; } if (!showTicket) firedRef.current = false; }, [showTicket]);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setValidationError(null); if (config.askRespondentName && !respondentName.trim()) { setValidationError("Tulis namamu dulu ya."); return; } for (const step of config.steps) { const err = getStepValidationError(step, answers); if (err) { setValidationError(err); return; } } if (isPreview) { setPreviewSubmitted(true); return; } await onSubmit(); };
  const style = <style>{`@keyframes datein-pp-pop-in{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes datein-pp-heart-float{0%,100%{transform:translateY(0) rotate(-8deg);opacity:.55}50%{transform:translateY(-11px) rotate(8deg);opacity:.9}}@keyframes datein-pp-bounce{0%,100%{transform:translateY(0)}45%{transform:translateY(-8px)}}@keyframes datein-pp-choice{0%{transform:scale(.98)}55%{transform:scale(1.015)}100%{transform:scale(1)}}@keyframes datein-pp-wiggle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}@media(prefers-reduced-motion:reduce){.datein-pp-motion,.datein-pp-pop-in,.datein-pp-bounce,.datein-pp-choice,.datein-pp-ears{animation:none!important;transition:none!important}}`}</style>;
  const bg = <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"><span className="datein-pp-motion absolute left-[8%] top-[18%] text-pink-300" style={{ animation: "datein-pp-heart-float 4s ease-in-out infinite" }}>♥</span><span className="datein-pp-motion absolute right-[9%] top-[34%] text-amber-300" style={{ animation: "datein-pp-heart-float 5s ease-in-out infinite .7s" }}>✦</span><span className="datein-pp-motion absolute bottom-[20%] left-[14%] text-rose-200" style={{ animation: "datein-pp-heart-float 4.5s ease-in-out infinite 1s" }}>♥</span></div>;
  const mascot = <div className="mb-2"><PastelBunnyMascot mood={showTicket ? "happy" : noAttempts ? "worried" : "shy"} onTap={() => setMascotTaps(n => n + 1)}/>{mascotTaps > 0 && <span key={mascotTaps} aria-live="polite" className="block text-center text-sm font-bold text-rose-700 datein-pp-bounce motion-reduce:animate-none">+♥</span>}{noAttempts > 0 && !showTicket && <p aria-live="polite" className="mx-auto mt-1 w-fit rounded-xl border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800">{["Yakin nolak? 🥺", "Eits meleset!", "Pilih yang pink aja~"][noAttempts % 3]}</p>}</div>;
  if (showTicket) return <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-b from-pink-50 to-rose-50 px-4 py-10">{style}{bg}<div className="relative mx-auto max-w-md"><section key="ticket" className="datein-pp-pop-in rounded-2xl border border-pink-200 bg-white p-6 shadow-md motion-reduce:animate-none"><div className="text-center">{mascot}<p className="mt-1 text-xs font-semibold uppercase tracking-widest text-rose-800">{title}</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{config.ticketTitle ?? "It's a Date!"}</h1>{respondentName.trim() && <p className="mt-1 text-sm text-slate-700">untuk {respondentName}</p>}</div><div className="my-4 border-t border-dashed border-pink-200"/><dl className="space-y-3 text-sm">{config.steps.map(step => <div key={step.id} className="rounded-xl bg-pink-50 px-3 py-2"><dt className="text-[11px] font-medium uppercase text-rose-800">{step.label}</dt><dd className="mt-0.5 font-semibold text-slate-800 [overflow-wrap:anywhere]">{formatAnswerDisplay(step, answers)}</dd></div>)}</dl>{config.ticketFooter && <div className="mt-4 text-center text-xs text-slate-700 [overflow-wrap:anywhere]">{renderSafeHtml(config.ticketFooter)}</div>}<p className="mt-3 text-center text-[10px] uppercase tracking-widest text-rose-800">{slug} • datein</p>{isPreview && <button type="button" onClick={() => { setPreviewSubmitted(false); setStage("opener"); setNoAttempts(0); }} className="mt-5 min-h-[44px] w-full rounded-lg border border-pink-200 px-4 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-rose-800">Ulangi Preview</button>}</section></div></div>;
  if (stage === "opener") return <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-b from-pink-50 to-rose-50 px-4 py-10">{style}{bg}<div className="relative mx-auto max-w-md">{isPreview && <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">Mode Preview: jawaban tidak dikirim</div>}<section key="opener" className="datein-pp-pop-in rounded-2xl border border-pink-200 bg-white p-6 text-center shadow-md motion-reduce:animate-none">{mascot}{config.openerEmoji && <div className="mt-2 text-4xl" aria-hidden="true">{config.openerEmoji}</div>}<p className="mt-3 text-xs font-semibold uppercase tracking-widest text-rose-800">{title}</p><h1 className="mt-2 text-2xl font-bold leading-snug text-slate-900">{config.openerTitle}</h1><div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{renderSafeHtml(config.openerMessage)}</div><div className="mt-6 flex flex-col gap-3"><button type="button" onClick={() => setStage("form")} className="min-h-[44px] w-full rounded-2xl bg-rose-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900 motion-reduce:transition-none">{config.yesLabel ?? "Yuk, mau!"}</button>{config.noLabel && <button type="button" onMouseEnter={config.playfulNoButton ? () => setNoAttempts(n => n + 1) : undefined} onClick={() => config.playfulNoButton && setNoAttempts(n => n + 1)} style={config.playfulNoButton && noAttempts ? { transform: `translate(${noOffset.x}px, ${noOffset.y}px) rotate(${noAttempts % 2 ? 2 : -2}deg)` } : undefined} className="min-h-[44px] w-full rounded-lg border border-pink-200 bg-pink-50 px-5 py-3 text-sm font-medium text-rose-800 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900 motion-reduce:transition-none">{config.noLabel}</button>}</div></section></div></div>;
  const progress = getProgressPercent(config.steps, answers);
  return <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-b from-pink-50 to-rose-50 px-4 py-10">{style}{bg}<div className="relative mx-auto max-w-md">{isPreview && <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">Mode Preview: jawaban tidak dikirim</div>}<form key="form" onSubmit={handleSubmit} noValidate className="datein-pp-pop-in space-y-5 rounded-2xl border border-pink-200 bg-white p-6 shadow-md motion-reduce:animate-none"><header className="flex items-center justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-widest text-rose-800">{title}</p><h2 className="text-lg font-bold text-slate-900">{config.openerTitle}</h2></div><button type="button" onClick={() => setStage("opener")} className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-rose-800 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-rose-900">Kembali</button></header><div aria-label="Progress jawaban"><div className="mb-1 flex justify-between text-xs font-medium text-slate-700"><span>Langkah terjawab</span><span>{countAnsweredSteps(config.steps, answers)}/{config.steps.length}</span></div><div className="h-2 overflow-hidden rounded-full bg-pink-100"><div className="h-full rounded-full bg-rose-700 transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }}/></div></div>{config.askRespondentName && <div className="space-y-1.5"><label htmlFor="pp-name" className="block text-sm font-semibold text-slate-800">Nama kamu <span className="text-rose-700">*</span></label><input id="pp-name" type="text" value={respondentName} onChange={e => onChangeRespondentName(e.target.value)} placeholder="Siapa namamu?" className="min-h-[44px] w-full rounded-lg border border-pink-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800"/></div>}{config.steps.map(step => <fieldset key={step.id} className="min-w-0 space-y-2"><legend className="text-sm font-semibold text-slate-800 [overflow-wrap:anywhere]">{step.label}{step.required && <span className="ml-1 text-rose-700">*</span>}</legend>{step.description && <div className="whitespace-pre-line text-xs text-slate-700 [overflow-wrap:anywhere]">{renderSafeHtml(step.description)}</div>}<StepField step={step} answers={answers} onChange={onChangeAnswer}/></fieldset>)}{(validationError || submitError) && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">{validationError ?? submitError}</div>}<button type="submit" disabled={isSubmitting} className="min-h-[44px] w-full rounded-2xl bg-rose-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900 motion-reduce:transition-none">{isSubmitting ? "Mengirim..." : "Kirim Jawaban"}</button></form></div></div>;
};

export const themeDefinition: ThemeDefinition = { meta, Component: ThemeComponent };
export default ThemeComponent;
