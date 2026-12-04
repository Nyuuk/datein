import React, { useEffect, useRef, useState } from "react";
import type { InviteStep, StepOption, ThemeComponentProps, ThemeDefinition, ThemeMeta } from "../../../shared/theme-contract";
import {
  encodeSingleFreeTextAnswer,
  fireConfetti,
  formatAnswerDisplay,
  getProgressPercent,
  getStepValidationError,
  parseSingleAnswer,
} from "../_utils";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";

export const meta: ThemeMeta = {
  id: "pixel-arcade",
  name: "Pixel Quest",
  tagline: "8-bit RPG date, pixel hero & love meter",
  description: "A tiny retro quest with pixel companions, a blocky love meter, and a keepsake ticket.",
  moodTags: ["pixel", "retro", "playful", "romantic"],
  previewColors: ["#FEF9EF", "#DB2777", "#1E1B4B"],
  supportsPlayfulNo: true,
};

function OptionCard({
  option,
  selected,
  disabled = false,
  prefix,
  onSelect,
}: {
  option: StepOption;
  selected: boolean;
  disabled?: boolean;
  prefix?: string;
  onSelect: () => void;
}) {
  const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(option.description ?? "");
  const labelContent = (
    <span className="block min-w-0 max-w-full [overflow-wrap:anywhere]">
      {prefix ? `${prefix} ` : ""}
      {option.emoji ? `${option.emoji} ` : ""}
      {option.label}
    </span>
  );
  const bodyContent = hasBodyContent ? (
    <span className="mt-1 block min-w-0 max-w-full whitespace-pre-line text-xs font-normal leading-relaxed text-[#1E1B4B]/80 [overflow-wrap:anywhere]">
      {nodesWithoutLinks}
    </span>
  ) : null;

  if (links.length > 0) {
    return (
      <div
        className={`w-full min-w-0 border-2 ${
          selected ? "border-pink-700 bg-pink-100" : "border-[#1E1B4B] bg-white"
        }`}
      >
        <button
          type="button"
          aria-pressed={selected}
          disabled={disabled}
          onClick={onSelect}
          className={`min-h-[44px] w-full min-w-0 cursor-pointer px-3.5 py-2.5 text-left hover:bg-amber-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700 disabled:cursor-not-allowed disabled:opacity-50 ${
            selected ? "font-bold" : ""
          }`}
        >
          {labelContent}
          {bodyContent}
        </button>
        <div className="flex flex-col items-start">
          {links.map((link, idx) => (
            <a
              key={idx}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] w-full inline-flex items-center border-t border-dashed border-[#1E1B4B]/20 px-3.5 py-2 text-xs font-bold text-indigo-800 underline hover:text-pink-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-indigo-700 [overflow-wrap:anywhere]"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`min-h-[44px] w-full min-w-0 cursor-pointer border-2 px-3.5 py-2.5 text-left hover:bg-amber-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700 disabled:cursor-not-allowed disabled:opacity-50 ${
        selected ? "border-pink-700 bg-pink-100 font-bold" : "border-[#1E1B4B] bg-white"
      }`}
    >
      {labelContent}
      {bodyContent}
    </button>
  );
}

function PixelCoupleScene({ onTap, attempts }: { onTap: () => void; attempts: number }) {
  return (
    <div className="relative mx-auto w-full max-w-[260px]" aria-label="Pixel hero and companion" role="group">
      <button
        type="button"
        onClick={onTap}
        aria-label="Tap the pixel adventurers"
        className="min-h-[44px] w-full cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
      >
        <svg key={attempts} viewBox="0 0 240 150" className="w-full" shapeRendering="crispEdges" role="img" aria-label="A pixel hero and a small cat companion in a field">
          <rect width="240" height="150" fill="#DFF4D8" />
          <path d="M0 112h240v38H0z" fill="#82C66B" />
          <path d="M20 100h12v12H20zm46 20h10v10H66zm126-18h12v10h-12z" fill="#F5D66E" />
          <g className="datein-px-hop">
            <rect x="67" y="48" width="42" height="44" fill="#1E1B4B" />
            <rect x="73" y="40" width="30" height="16" fill="#F4B183" />
            <rect x="70" y="34" width="36" height="12" fill="#6B3E2E" />
            <rect x="77" y="50" width="5" height="6" fill="#1E1B4B" />
            <rect x="94" y="50" width="5" height="6" fill="#1E1B4B" />
            <rect x="77" y="63" width="22" height="14" fill="#DB2777" />
            <rect x="72" y="92" width="13" height="18" fill="#3730A3" />
            <rect x="92" y="92" width="13" height="18" fill="#3730A3" />
            <rect x="65" y="106" width="23" height="7" fill="#1E1B4B" />
            <rect x="90" y="106" width="23" height="7" fill="#1E1B4B" />
          </g>
          <g className="datein-px-hop" style={{ animationDelay: ".18s" }}>
            <path d="M145 72h38v30h-38z" fill="#F4A6C1" />
            <path d="M148 72l-7-18 20 11 16-11-3 18" fill="#DB2777" />
            <rect x="153" y="83" width="5" height="5" fill="#1E1B4B" />
            <rect x="170" y="83" width="5" height="5" fill="#1E1B4B" />
            <rect x="161" y="94" width="8" height="4" fill="#9D174D" />
          </g>
          <g className="datein-px-float" fill="#DB2777">
            <path d="M120 46h8v8h8v8h-8v8h-8v-8h-8v-8h8z" />
            <path d="M35 57h5v5h5v5h-5v5h-5v-5h-5v-5h5z" />
          </g>
        </svg>
      </button>
      {attempts > 0 && (
        <span
          aria-live="polite"
          className="absolute -top-2 left-1/2 -translate-x-1/2 border-2 border-[#1E1B4B] bg-white px-2 py-1 font-mono text-xs font-black text-[#1E1B4B] shadow-[2px_2px_0_#1E1B4B]"
        >
          {attempts % 2 ? "+10 LOVE!" : "HP UP!"}
        </span>
      )}
    </div>
  );
}

const pixelCss = `@keyframes datein-px-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@keyframes datein-px-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}.datein-px-hop{animation:datein-px-hop 1.6s steps(2,end) 2 forwards;transform-box:fill-box;transform-origin:center bottom}.datein-px-float{animation:datein-px-float 2s ease-in-out 2 forwards}@media(prefers-reduced-motion:reduce){.datein-px-hop,.datein-px-float{animation:none!important}}`;

export const ThemeComponent: React.FC<ThemeComponentProps> = (p) => {
  const {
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
  } = p;
  const [stage, setStage] = useState<"opener" | "form">("opener");
  const [attempts, setAttempts] = useState(0);
  const [noAttempts, setNoAttempts] = useState(0);
  const [error, setError] = useState("");
  const [previewDone, setPreviewDone] = useState(false);
  const celebrated = useRef(false);
  const showTicket = isSubmitted || (isPreview && previewDone);

  useEffect(() => {
    if (showTicket && !celebrated.current) {
      celebrated.current = true;
      fireConfetti({ colors: ["#DB2777", "#F59E0B", "#10B981", "#6366F1"] });
    }
    if (!showTicket) celebrated.current = false;
  }, [showTicket]);

  const progress = getProgressPercent(config.steps, answers);
  const noOffsets = [
    { x: 34, y: -16 },
    { x: -36, y: 14 },
    { x: 26, y: 18 },
    { x: -28, y: -18 },
    { x: 40, y: 6 },
  ];
  const noOffset = noAttempts > 0 ? noOffsets[(noAttempts - 1) % noOffsets.length] : { x: 0, y: 0 };

  const handleNo = () => {
    if (config.playfulNoButton) setNoAttempts((count) => count + 1);
    else setAttempts((count) => count + 1);
  };

  const updateMulti = (s: InviteStep, id: string) => {
    const old = Array.isArray(answers[s.id]) ? (answers[s.id] as string[]) : [];
    if (old.includes(id)) onChangeAnswer(s.id, old.filter((x) => x !== id));
    else if (s.max === undefined || old.length < s.max) onChangeAnswer(s.id, [...old, id]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (config.askRespondentName && !respondentName.trim()) {
      setError("Isi namamu dulu, petualang!");
      return;
    }
    for (const s of config.steps) {
      const validationError = getStepValidationError(s, answers);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    if (isPreview) setPreviewDone(true);
    else await onSubmit();
  };

  return (
    /* Cream dot-grid surface evokes retro RPG graph-paper identity motif */
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[#FEF9EF] text-[#1E1B4B] antialiased"
      style={{ backgroundImage: "radial-gradient(#d9cba8 0.7px, transparent 0.7px)", backgroundSize: "12px 12px" }}
    >
      <style>{pixelCss}</style>
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-7">
        {isPreview && (
          <p className="mb-3 border-2 border-[#1E1B4B] bg-amber-100 px-3 py-2 text-center text-sm font-bold">
            PREVIEW: jawaban tidak dikirim
          </p>
        )}
        {showTicket ? (
          <section
            aria-label="Quest ticket"
            className="w-full min-w-0 overflow-hidden border-2 border-[#1E1B4B] bg-white p-5 shadow-[4px_4px_0_#1E1B4B]"
          >
            <p className="text-center font-mono text-xs font-black text-pink-800">✦ QUEST CLEAR ✦</p>
            <h1 className="mt-2 text-center font-mono text-2xl font-black">QUEST ACCEPTED! ★</h1>
            <div className="my-4 text-center text-5xl" aria-hidden="true">
              🏆 💗
            </div>
            <h2 className="text-center text-lg font-bold [overflow-wrap:anywhere]">{config.ticketTitle || title}</h2>
            {respondentName.trim() && (
              <p className="mt-2 text-center [overflow-wrap:anywhere]">For {respondentName}</p>
            )}
            <dl className="mt-4 divide-y-2 divide-dashed divide-indigo-200">
              {config.steps.map((s) => (
                <div key={s.id} className="min-w-0 py-2">
                  <dt className="min-w-0 max-w-full text-xs font-bold text-indigo-800 [overflow-wrap:anywhere]">{s.label}</dt>
                  <dd className="min-w-0 max-w-full font-semibold [overflow-wrap:anywhere]">{formatAnswerDisplay(s, answers)}</dd>
                </div>
              ))}
            </dl>
            {config.ticketFooter && (
              <div className="mt-3 text-center text-sm [overflow-wrap:anywhere]">{renderSafeHtml(config.ticketFooter)}</div>
            )}
            {isPreview && (
              <button
                type="button"
                className="mt-4 min-h-[44px] w-full border-2 border-[#1E1B4B] font-bold hover:bg-amber-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                onClick={() => {
                  setPreviewDone(false);
                  setStage("opener");
                }}
              >
                Play again
              </button>
            )}
          </section>
        ) : stage === "opener" ? (
          <section className="w-full min-w-0 overflow-hidden border-2 border-[#1E1B4B] bg-white p-5 text-center shadow-[4px_4px_0_#1E1B4B]">
            <p className="font-mono text-xs font-black text-indigo-800 [overflow-wrap:anywhere]">{title} / DATE QUEST</p>
            <h1 className="mt-3 text-2xl font-black leading-tight [overflow-wrap:anywhere]">{config.openerTitle}</h1>
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">
              {renderSafeHtml(config.openerMessage)}
            </div>
            <div className="my-4">
              <PixelCoupleScene attempts={attempts} onTap={() => setAttempts((n) => n + 1)} />
            </div>
            <div className="flex min-h-[44px] items-center justify-center gap-2 font-mono text-xs font-bold" aria-live="polite">
              {(config.playfulNoButton ? noAttempts : attempts) > 0 &&
                ["MISS! +0 DMG", "Cannot flee this date!", "Enemy used Cute Eyes!"][
                  (config.playfulNoButton ? noAttempts : attempts) % 3
                ]}
            </div>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => setStage("form")}
                className="min-h-[44px] w-full cursor-pointer border-2 border-[#1E1B4B] bg-pink-700 px-4 py-3 font-bold text-white shadow-[3px_3px_0_#1E1B4B] hover:bg-pink-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                {config.yesLabel || "Accept the quest"}
              </button>
              {config.noLabel && (
                <button
                  type="button"
                  onMouseEnter={config.playfulNoButton ? handleNo : undefined}
                  onClick={handleNo}
                  style={{
                    transform:
                      config.playfulNoButton && noAttempts > 0
                        ? `translate(${noOffset.x}px, ${noOffset.y}px)`
                        : undefined,
                  }}
                  className="min-h-[44px] w-full cursor-pointer border-2 border-[#1E1B4B] bg-[#FEF9EF] px-4 py-2 font-semibold transition-transform duration-200 motion-reduce:transition-none hover:bg-amber-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                >
                  {config.noLabel}
                </button>
              )}
            </div>
          </section>
        ) : (
          <form
            noValidate
            onSubmit={submit}
            className="w-full min-w-0 overflow-hidden space-y-4 border-2 border-[#1E1B4B] bg-white p-5 shadow-[4px_4px_0_#1E1B4B]"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-black text-indigo-800">QUEST LOG</p>
                <h1 className="text-xl font-black [overflow-wrap:anywhere]">{config.openerTitle}</h1>
              </div>
              <button
                type="button"
                onClick={() => setStage("opener")}
                className="min-h-[44px] shrink-0 cursor-pointer border-2 border-[#1E1B4B] px-3 text-sm font-bold hover:bg-amber-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
              >
                Back
              </button>
            </header>
            <div
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Love meter ${progress}%`}
              className="border-2 border-[#1E1B4B] p-2"
            >
              <div className="flex justify-between text-xs font-black">
                <span>LOVE / QUEST</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 border border-[#1E1B4B] ${
                      i < Math.ceil(progress / 10) ? "bg-pink-600" : "bg-[#FEF9EF]"
                    }`}
                  />
                ))}
              </div>
            </div>
            {config.askRespondentName && (
              <label className="block min-w-0 max-w-full text-sm font-bold">
                Nama petualang
                <input
                  className="mt-1 min-h-[44px] w-full min-w-0 max-w-full border-2 border-[#1E1B4B] px-3 font-normal focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                  value={respondentName}
                  onChange={(e) => onChangeRespondentName(e.target.value)}
                />
              </label>
            )}
            {config.steps.map((s) => {
              const v = answers[s.id];
              const max = s.max ?? 5;
              const min = s.type === "rating" ? (s.min ?? 1) : 1;
              return (
                <fieldset key={s.id} className="min-w-0 w-full space-y-2.5">
                  <legend className="min-w-0 max-w-full font-bold [overflow-wrap:anywhere]">
                    {s.label}
                    {s.required ? " *" : ""}
                  </legend>
                  {s.description && (
                    <div className="min-w-0 max-w-full whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">
                      {renderSafeHtml(s.description)}
                    </div>
                  )}
                  {s.type === "single" &&
                    (() => {
                      const parsed = parseSingleAnswer(v);
                      return (s.options ?? []).map((o) => {
                        const selected = parsed?.optionId === o.id;
                        return (
                          <div key={o.id} className="space-y-2">
                            <OptionCard
                              option={o}
                              selected={selected}
                              onSelect={() => {
                                if (o.allowFreeText) {
                                  if (!selected) {
                                    onChangeAnswer(s.id, encodeSingleFreeTextAnswer(o.id, ""));
                                  }
                                } else {
                                  onChangeAnswer(s.id, o.id);
                                }
                              }}
                            />
                            {o.allowFreeText && selected && (
                              <input
                                type="text"
                                aria-label={`Isian untuk ${o.label}`}
                                placeholder={o.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                                value={parsed?.freeText ?? ""}
                                onChange={(e) => onChangeAnswer(s.id, encodeSingleFreeTextAnswer(o.id, e.target.value))}
                                className="min-h-[44px] w-full border-2 border-[#1E1B4B] bg-white px-3 text-sm text-[#1E1B4B] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                              />
                            )}
                          </div>
                        );
                      });
                    })()}
                  {s.type === "multi" && (
                    <>
                      <p className="text-xs">
                        {s.min ? `Minimum ${s.min}` : ""}
                        {s.max ? ` · Maksimum ${s.max}` : ""}
                      </p>
                      {(s.options ?? []).map((o) => {
                        const selected = Array.isArray(v) && v.includes(o.id);
                        const disabled = !selected && s.max !== undefined && Array.isArray(v) && v.length >= s.max;
                        return (
                          <OptionCard
                            key={o.id}
                            option={o}
                            selected={selected}
                            disabled={disabled}
                            prefix={selected ? "☑" : "□"}
                            onSelect={() => updateMulti(s, o.id)}
                          />
                        );
                      })}
                    </>
                  )}
                  {s.type === "text" && (
                    <div className="space-y-1">
                      <label htmlFor={`step-input-${s.id}`} className="block text-xs font-semibold text-indigo-900">
                        Jawabanmu
                      </label>
                      <textarea
                        id={`step-input-${s.id}`}
                        rows={3}
                        value={typeof v === "string" ? v : ""}
                        placeholder={s.placeholder || "Tulis jawaban..."}
                        onChange={(e) => onChangeAnswer(s.id, e.target.value)}
                        className="w-full min-w-0 max-w-full border-2 border-[#1E1B4B] p-3 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                      />
                    </div>
                  )}
                  {s.type === "datetime" && (
                    <div className="space-y-1">
                      <label htmlFor={`step-input-${s.id}`} className="block text-xs font-semibold text-indigo-900">
                        Tanggal dan waktu
                      </label>
                      <input
                        id={`step-input-${s.id}`}
                        type="datetime-local"
                        value={typeof v === "string" ? v : ""}
                        onChange={(e) => onChangeAnswer(s.id, e.target.value)}
                        className="min-h-[44px] w-full min-w-0 max-w-full border-2 border-[#1E1B4B] p-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700"
                      />
                    </div>
                  )}
                  {s.type === "rating" && (
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: Math.max(1, max - min + 1) }, (_, i) => min + i).map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`Rate ${n}`}
                          aria-pressed={v === n}
                          onClick={() => onChangeAnswer(s.id, n)}
                          className={`min-h-[44px] min-w-[44px] cursor-pointer border-2 border-[#1E1B4B] px-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700 ${
                            v === n ? "bg-amber-300" : "bg-white hover:bg-amber-100"
                          }`}
                        >
                          ★{n}
                        </button>
                      ))}
                    </div>
                  )}
                </fieldset>
              );
            })}
            {(error || submitError) && (
              <p role="alert" className="border-2 border-red-800 bg-red-50 p-3 font-semibold text-red-900 [overflow-wrap:anywhere]">
                {error || submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] w-full cursor-pointer border-2 border-[#1E1B4B] bg-indigo-800 px-4 py-3 font-bold text-white hover:bg-indigo-900 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Saving quest…" : "Finish the quest"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export const themeDefinition: ThemeDefinition = { meta, Component: ThemeComponent };
export default ThemeComponent;
