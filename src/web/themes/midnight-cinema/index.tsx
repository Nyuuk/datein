import React, { useEffect, useMemo, useRef, useState } from "react"
import type { InviteStep, ThemeComponentProps, AnswersMap, ThemeMeta, ThemeDefinition } from "../../../shared/theme-contract";
import {
  formatAnswerDisplay,
  getStepValidationError,
  getProgressPercent,
  countAnsweredSteps,
  fireConfetti,
  encodeSingleFreeTextAnswer,
  parseSingleAnswer,
} from "../_utils";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";

const SAFE_HTML_OPTS = { tone: "dark" } as const;

const NO_OFFSETS = [
  { x: 30, y: -14 },
  { x: -32, y: 12 },
  { x: 22, y: 16 },
  { x: -24, y: -12 },
  { x: 36, y: 6 },
];

// ── Perforation row ──────────────────────────────────────────────────────────
function Perforation() {
  return <div className="flex justify-between overflow-hidden py-1" aria-hidden="true">{Array.from({ length: 28 }).map((_, i) => <span key={i} className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B1020]" />)}</div>;
}

function PopcornBuddyMascot({ noAttempts, showTicket }: { noAttempts: number; showTicket: boolean }) {
  const [hopping, setHopping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const hop = () => { setHopping(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setHopping(false), 700); };
  return <div className="relative mx-auto mb-5 w-fit text-center">
    {noAttempts > 0 && !showTicket && <p role="status" className="datein-mc-reveal absolute bottom-full left-1/2 mb-2 w-max max-w-[min(18rem,85vw)] -translate-x-1/2 rounded-xl border border-[#F59E0B]/50 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#172033] shadow-lg">{noAttempts % 2 ? "Filmnya keburu mulai nih 🍿" : "Kursi VIP nunggu kamu lho!"}</p>}
    <button type="button" onClick={hop} aria-label="Ketuk maskot popcorn" className={`relative min-h-[44px] min-w-[100px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FBBF24] ${hopping ? "datein-mc-hop" : ""}`}>
      <svg viewBox="0 0 150 130" className="mx-auto h-32 w-36 overflow-visible" role="img" aria-label={showTicket ? "Maskot popcorn merayakan tiket" : "Maskot popcorn"}>
        <g className="datein-mc-reel" transform="translate(119 28)"><circle r="20" fill="none" stroke="#F59E0B" strokeWidth="5"/><circle r="5" fill="#F59E0B"/><path d="M0-15v10m0 10v10M-15 0h10m10 0h10M-11-11l7 7m8 8 7 7m0-22L4-4m-8 8-7 7" stroke="#F59E0B" strokeWidth="3"/></g>
        <g className={hopping ? "datein-mc-kernel-hop" : ""}><path d="M35 43h78l-9 70H44z" fill="#F8FAFC" stroke="#F59E0B" strokeWidth="3"/><path d="M48 45h12l-3 65H45zm28 0h12v65H73zm27 0h10l-8 65H97z" fill="#E11D48"/><path d="M36 42c-7-10 1-20 10-15 1-13 15-16 20-6 8-13 22-8 22 3 9-9 19-3 17 7 14-4 18 8 10 15z" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3"/><ellipse cx="66" cy="70" rx="4" ry="5" fill="#172033"/><ellipse cx="91" cy="70" rx="4" ry="5" fill="#172033"/><path d="M69 84q9 11 18 0" fill="none" stroke="#172033" strokeWidth="3" strokeLinecap="round"/><path d="M62 69q4-6 8 0" fill="none" stroke="#172033" strokeWidth="2"/><circle className="datein-mc-kernel" cx="51" cy="18" r="5" fill="#FBBF24"/><circle className="datein-mc-kernel" cx="95" cy="14" r="4" fill="#FBBF24"/><circle className="datein-mc-kernel" cx="111" cy="27" r="3" fill="#FBBF24"/></g>
        {showTicket && <g transform="rotate(-12 75 88)"><rect x="49" y="85" width="61" height="28" rx="4" fill="#FBBF24" stroke="#FFF7D6" strokeWidth="2"/><text x="79" y="97" textAnchor="middle" fill="#172033" fontSize="7" fontWeight="bold">ADMIT ONE</text><text x="79" y="107" textAnchor="middle" fill="#172033" fontSize="5">★ DATE NIGHT ★</text></g>}
        {hopping && <text x="12" y="46" fill="#FBBF24" fontSize="17">★</text>}
      </svg>
    </button>
  </div>;
}

function CinemaEffects() { return <><div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"><span className="datein-mc-spotlight absolute -left-24 top-0 h-96 w-96 rounded-full bg-[#F59E0B]/[0.07] blur-3xl"/><span className="datein-mc-twinkle absolute right-[14%] top-24 text-[#FBBF24]/50">✦</span><span className="datein-mc-twinkle absolute bottom-32 left-[12%] text-[#FBBF24]/40">✦</span></div><style>{`@keyframes datein-mc-bulb{0%,100%{opacity:.38}50%{opacity:1}}@keyframes datein-mc-reveal{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes datein-mc-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-13px) rotate(-3deg)}}@keyframes datein-mc-kernel{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@keyframes datein-mc-reel{to{transform:rotate(360deg)}}@keyframes datein-mc-twinkle{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:.9;transform:scale(1.15)}}.datein-mc-bulb{animation:datein-mc-bulb 1.8s ease-in-out infinite}.datein-mc-reveal{animation:datein-mc-reveal .45s ease-out both}.datein-mc-hop{animation:datein-mc-hop .65s ease-in-out}.datein-mc-kernel-hop{animation:datein-mc-kernel .35s ease-in-out 2}.datein-mc-kernel{transform-box:fill-box;transform-origin:center;animation:datein-mc-kernel 1.7s ease-in-out infinite}.datein-mc-reel{transform-box:fill-box;transform-origin:center;animation:datein-mc-reel 28s linear infinite}.datein-mc-twinkle{animation:datein-mc-twinkle 3s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.datein-mc-bulb,.datein-mc-reveal,.datein-mc-hop,.datein-mc-kernel-hop,.datein-mc-kernel,.datein-mc-reel,.datein-mc-twinkle{animation:none!important}}`}</style></>; }

function Marquee({ children }: { children: React.ReactNode }) { return <div className="relative border-y border-[#F59E0B]/30 bg-[#0B1020] px-4 py-3 text-center"><div aria-hidden="true" className="mb-2 flex justify-around">{Array.from({length:12},(_,i)=><i key={i} className="datein-mc-bulb h-1.5 w-1.5 rounded-full bg-[#FBBF24]" style={{animationDelay:`${i*110}ms`}}/>)}</div><p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#FBBF24]">{children}</p><div aria-hidden="true" className="mt-2 flex justify-around">{Array.from({length:12},(_,i)=><i key={i} className="datein-mc-bulb h-1.5 w-1.5 rounded-full bg-[#FBBF24]" style={{animationDelay:`${i*110}ms`}}/>)}</div></div>; }

function StepField({
  step,
  answers,
  onChange,
}: {
  step: InviteStep;
  answers: AnswersMap;
  onChange: (id: string, val: string | string[] | number) => void;
}) {
  const val = answers[step.id];
  const selectedList = Array.isArray(val) ? (val as string[]) : [];
  const ratingMin = step.min ?? 1;
  const ratingMax = step.max ?? 5;
  const multiMax = step.max;
  const reachedMax = multiMax !== undefined && selectedList.length >= multiMax;

  const toggleMulti = (optId: string) => {
    if (selectedList.includes(optId)) onChange(step.id, selectedList.filter((x) => x !== optId));
    else if (!reachedMax) onChange(step.id, [...selectedList, optId]);
  };

  const optionBase = (selected: boolean) =>
    `min-h-[44px] w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${
      selected
        ? "border-[#F59E0B] bg-[#F59E0B]/10 text-[#FBBF24] font-semibold"
        : "border-[#1E2D4A] bg-[#0F172A] text-[#CBD5E1] hover:border-[#F59E0B]/40 hover:bg-[#1E2D4A]"
    }`;

  if (step.type === "single") {
    const parsed = parseSingleAnswer(val);
    return (
      <div className="flex flex-col gap-2">
        {(step.options ?? []).map((opt) => {
          const isSelected = parsed?.optionId === opt.id;
          const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(
            opt.description ?? "",
            SAFE_HTML_OPTS,
          );
          const handleClick = () => {
            if (opt.allowFreeText) {
              if (isSelected) return;
              onChange(step.id, encodeSingleFreeTextAnswer(opt.id, ""));
              return;
            }
            onChange(step.id, opt.id);
          };
          return (
            <div key={opt.id} className="min-w-0 space-y-1.5">
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={handleClick}
                className={optionBase(isSelected)}
              >
                <span className="flex items-center gap-3">
                  {opt.emoji && <span aria-hidden="true" className="shrink-0 text-base">{opt.emoji}</span>}
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block">{opt.label}</span>
                    {hasBodyContent && (
                      <span className="mt-0.5 block whitespace-pre-line text-xs font-normal text-[#94A3B8] [overflow-wrap:anywhere]">
                        {nodesWithoutLinks}
                      </span>
                    )}
                  </span>
                </span>
              </button>
              {links.length > 0 && (
                <div className="flex flex-col divide-y divide-[#1E2D4A] rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-3">
                  {links.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center py-2 text-xs font-bold text-amber-300 underline hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] [overflow-wrap:anywhere]"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              )}
              {opt.allowFreeText && isSelected && (
                <input
                  type="text"
                  aria-label={`Isian untuk ${opt.label}`}
                  placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                  value={parsed?.freeText ?? ""}
                  onChange={(e) => onChange(step.id, encodeSingleFreeTextAnswer(opt.id, e.target.value))}
                  className="min-h-[44px] w-full rounded-lg border border-[#F59E0B]/60 bg-[#0F172A] px-4 py-2.5 text-sm text-[#E2E8F0] placeholder:text-[#94A3B8] focus:border-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (step.type === "multi") {
    return (
      <div className="space-y-2">
        {(step.min !== undefined || step.max !== undefined) && (
          <p className="text-xs text-[#F59E0B]/80">
            {step.min !== undefined && step.max !== undefined
              ? `Pilih ${step.min}–${step.max} pilihan (${selectedList.length}/${step.max})`
              : step.max !== undefined
                ? `Maks. ${step.max} pilihan (${selectedList.length}/${step.max})`
                : `Min. ${step.min} pilihan`}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {(step.options ?? []).map((opt) => {
            const sel = selectedList.includes(opt.id);
            const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(
              opt.description ?? "",
              SAFE_HTML_OPTS,
            );
            return (
              <div key={opt.id} className="min-w-0 space-y-1.5">
                <button
                  type="button"
                  aria-pressed={sel}
                  disabled={!sel && reachedMax}
                  onClick={() => toggleMulti(opt.id)}
                  className={`${optionBase(sel)} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.emoji && <span aria-hidden="true" className="shrink-0">{opt.emoji}</span>}
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        <span className="block">{opt.label}</span>
                        {hasBodyContent && (
                          <span className="mt-0.5 block whitespace-pre-line text-xs font-normal text-[#94A3B8] [overflow-wrap:anywhere]">
                            {nodesWithoutLinks}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className={`shrink-0 text-xs ${sel ? "text-[#FBBF24]" : "text-[#94A3B8]"}`}>{sel ? "★" : "☆"}</span>
                  </span>
                </button>
                {links.length > 0 && (
                  <div className="flex flex-col divide-y divide-[#1E2D4A] rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-3">
                    {links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center py-2 text-xs font-bold text-amber-300 underline hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] [overflow-wrap:anywhere]"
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
  }

  if (step.type === "text") {
    return (
      <textarea aria-label={step.label} rows={3} value={typeof val === "string" ? val : ""} onChange={(e) => onChange(step.id, e.target.value)} placeholder={step.placeholder ?? "Tulis di sini..."} className="w-full rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-4 py-3 text-sm text-[#E2E8F0] placeholder:text-[#94A3B8] focus:border-[#F59E0B]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] focus:ring-1 focus:ring-[#F59E0B]/30" />
    );
  }

  if (step.type === "datetime") {
    return (
      <input aria-label={step.label} type="datetime-local" value={typeof val === "string" ? val : ""} onChange={(e) => onChange(step.id, e.target.value)} className="min-h-[44px] w-full rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-4 py-2.5 text-sm text-[#E2E8F0] focus:border-[#F59E0B]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] focus:ring-1 focus:ring-[#F59E0B]/30" />
    );
  }

  if (step.type === "rating") {
    const nums = Array.from({ length: ratingMax - ratingMin + 1 }, (_, i) => ratingMin + i);
    return (
      <div className="flex flex-wrap gap-2">
        {nums.map((n) => (
          <button key={n} type="button" aria-pressed={val === n} onClick={() => onChange(step.id, n)} className={`min-h-[44px] min-w-[44px] rounded-lg border px-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${val === n ? "border-[#F59E0B] bg-[#F59E0B] text-[#0B1020]" : "border-[#1E2D4A] bg-[#0F172A] text-[#CBD5E1] hover:border-[#F59E0B]/40"}`}>
            {n}
          </button>
        ))}
      </div>
    );
  }

  return null;
}

// ── Main component ──────────────────────────────────────────────────────────

const ThemeComponent: React.FC<ThemeComponentProps> = ({
  slug,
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
  const progressPercent = getProgressPercent(config.steps, answers);
  const previousTicketState = useRef(false);
  useEffect(() => {
    if (showTicket && !previousTicketState.current) fireConfetti({ colors: ["#F59E0B", "#FBBF24", "#FEF3C7", "#E11D48"] });
    previousTicketState.current = showTicket;
  }, [showTicket]);

  const noOffset = useMemo(() => noAttempts > 0 ? NO_OFFSETS[(noAttempts - 1) % NO_OFFSETS.length] : { x: 0, y: 0 }, [noAttempts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (config.askRespondentName && respondentName.trim().length === 0) {
      setValidationError("Mohon isi namamu terlebih dahulu.");
      return;
    }
    for (const step of config.steps) {
      const err = getStepValidationError(step, answers);
      if (err) { setValidationError(err); return; }
    }
    if (isPreview) { setPreviewSubmitted(true); return; }
    await onSubmit();
  };

  // ── Cinema ticket ─────────────────────────────────────────────────────────
  if (showTicket) {
    return (
      <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0B1020] px-4 py-10">
        <CinemaEffects/><div className="relative z-10 mx-auto max-w-md">
          <div className="datein-mc-reveal relative overflow-hidden rounded-xl border border-[#1E2D4A] bg-[#131B2E] shadow-xl">
            <span aria-hidden="true" className="absolute -left-3 top-[56%] z-20 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0B1020]" />
            <span aria-hidden="true" className="absolute -right-3 top-[56%] z-20 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0B1020]" />
            {/* Ticket header */}
            <div className="bg-[#0B1020] px-5 py-5 text-center">
              <Marquee>★ ADMIT ONE ★</Marquee>
              <PopcornBuddyMascot noAttempts={noAttempts} showTicket/>
              <h1 className="mt-2 text-2xl font-bold tracking-wide text-[#F8FAFC]">
                {config.ticketTitle ?? "It's a Date Night!"}
              </h1>
              <p className="mt-1 text-xs text-[#F59E0B]">{title}</p>
              {respondentName.trim() && (
                <p className="mt-1 text-xs text-[#94A3B8]">PEMEGANG TIKET: {respondentName.toUpperCase()}</p>
              )}
            </div>

            <Perforation />

            {/* Answers */}
            <div className="divide-y divide-[#1E2D4A] px-5">
              {config.steps.map((step) => (
                <div key={step.id} className="py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#F59E0B]">{step.label}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#E2E8F0] [overflow-wrap:anywhere]">{formatAnswerDisplay(step, answers)}</p>
                </div>
              ))}
            </div>

            <Perforation />

            {/* Footer */}
            <div className="px-5 py-4 text-center">
              {config.ticketFooter && (
                <div className="mb-2 text-xs text-[#94A3B8] [overflow-wrap:anywhere]">
                  {renderSafeHtml(config.ticketFooter, SAFE_HTML_OPTS)}
                </div>
              )}
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94A3B8]">
                {slug} · datein cinema
              </p>
            </div>
          </div>

          {isPreview && (
            <button type="button" onClick={() => { setPreviewSubmitted(false); setStage("opener"); }} className="mt-4 min-h-[44px] w-full rounded-lg border border-[#1E2D4A] bg-[#131B2E] px-4 py-2.5 text-sm font-medium text-[#94A3B8] hover:bg-[#1E2D4A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]">
              ← Ulangi Preview
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Opener ────────────────────────────────────────────────────────────────
  if (stage === "opener") {
    return (
      <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0B1020] px-4 py-10">
        <CinemaEffects/><div className="relative z-10 mx-auto max-w-md">
          {isPreview && (
            <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs font-medium text-amber-400">
              Mode Preview: jawaban tidak dikirim
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-[#1E2D4A] bg-[#131B2E] text-center shadow-xl">
            {/* Marquee header */}
            <Marquee>★ NOW SHOWING ★</Marquee>
            <div className="px-6 py-6">
              <PopcornBuddyMascot noAttempts={noAttempts} showTicket={false}/>
              {config.openerEmoji && (
                <div className="mb-3 text-5xl" aria-hidden="true">{config.openerEmoji}</div>
              )}
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F59E0B]">{title}</p>
              <h1 className="mt-2 text-2xl font-bold leading-snug tracking-wide text-[#F8FAFC]">
                {config.openerTitle}
              </h1>
              <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#94A3B8] [overflow-wrap:anywhere]">
                {renderSafeHtml(config.openerMessage, SAFE_HTML_OPTS)}
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button type="button" onClick={() => setStage("form")} className="min-h-[44px] w-full rounded-lg bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#0B1020] transition hover:bg-[#FBBF24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]">
                  {config.yesLabel ?? "Ambil Tiketku 🎬"}
                </button>
                {config.noLabel && (
                  <button
                    type="button"
                    onMouseEnter={config.playfulNoButton ? () => setNoAttempts((n) => n + 1) : undefined}
                    onClick={() => config.playfulNoButton && setNoAttempts((n) => n + 1)}
                    style={config.playfulNoButton && noAttempts > 0 ? { transform: `translate(${noOffset.x}px, ${noOffset.y}px)` } : undefined}
                    className="min-h-[44px] w-full rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-5 py-3 text-sm font-medium text-[#94A3B8] transition-transform motion-reduce:transition-none hover:bg-[#1E2D4A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
                  >
                    {config.noLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0B1020] px-4 py-10">
      <CinemaEffects/><div className="relative z-10 mx-auto max-w-md">
        {isPreview && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs font-medium text-amber-400">
            Mode Preview: jawaban tidak dikirim
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="datein-mc-reveal space-y-5 overflow-hidden rounded-xl border border-[#1E2D4A] bg-[#131B2E] p-6 shadow-xl">
          <header className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F59E0B]">{title}</p>
              <h2 className="text-lg font-bold tracking-wide text-[#F8FAFC]">{config.openerTitle}</h2>
            </div>
            <button type="button" onClick={() => setStage("opener")} className="min-h-[44px] rounded-lg px-3 text-xs font-medium text-[#94A3B8] hover:bg-[#1E2D4A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]">
              ← Kembali
            </button>
          </header>

          <div className="space-y-1.5" aria-label="Progress Reel">
            <div className="flex justify-between text-xs font-semibold text-[#CBD5E1]"><span>Reel Progress</span><span>{countAnsweredSteps(config.steps, answers)}/{config.steps.length} · {progressPercent}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-[#0B1020]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}><div className="h-full rounded-full bg-[#FBBF24] transition-[width] motion-reduce:transition-none" style={{width:`${progressPercent}%`}}/></div>
          </div>

          {config.askRespondentName && (
            <div className="space-y-1.5">
              <label htmlFor="mc-name" className="block text-sm font-semibold text-[#E2E8F0]">
                Nama kamu <span className="text-[#F59E0B]">*</span>
              </label>
              <input aria-label="Nama kamu" id="mc-name" type="text" value={respondentName} onChange={(e) => onChangeRespondentName(e.target.value)} placeholder="Nama kamu..." className="min-h-[44px] w-full rounded-lg border border-[#1E2D4A] bg-[#0F172A] px-4 py-2.5 text-sm text-[#E2E8F0] placeholder:text-[#94A3B8] focus:border-[#F59E0B]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] focus:ring-1 focus:ring-[#F59E0B]/30" />
            </div>
          )}

          {config.steps.map((step) => (
            <fieldset key={step.id} className="min-w-0 space-y-2">
              <legend className="text-sm font-semibold text-[#E2E8F0] [overflow-wrap:anywhere]">
                {step.label}
                {step.required && <span className="ml-1 text-[#F59E0B]">*</span>}
              </legend>
              {step.description && (
                <div className="whitespace-pre-line text-xs text-slate-400 [overflow-wrap:anywhere]">
                  {renderSafeHtml(step.description, SAFE_HTML_OPTS)}
                </div>
              )}
              <StepField step={step} answers={answers} onChange={onChangeAnswer} />
            </fieldset>
          ))}

          {(validationError || submitError) && (
            <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
              {validationError ?? submitError}
            </div>
          )}

          <button type="submit" disabled={isSubmitting} className="min-h-[44px] w-full rounded-lg bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#0B1020] transition hover:bg-[#FBBF24] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]">
            {isSubmitting ? "Memproses Tiket..." : "Konfirmasi Tiket 🎬"}
          </button>
        </form>
      </div>
    </div>
  );
};

export const meta: ThemeMeta = {
  id: "midnight-cinema",
  name: "Midnight Cinema",
  tagline: "Malam film dengan tiket personal",
  description: "Undangan bernuansa bioskop klasik, lengkap dengan tiket dan pilihan rencana.",
  moodTags: ["cinema", "night", "playful"],
  previewColors: ["#0B1020", "#F59E0B", "#E11D48"],
  supportsPlayfulNo: true,
};

export const themeDefinition: ThemeDefinition = { meta, Component: ThemeComponent };
export default ThemeComponent;
