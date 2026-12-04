import React, { useEffect, useRef, useState } from "react";
import type { InviteStep, StepOption, ThemeComponentProps, ThemeDefinition, ThemeMeta } from "../../../shared/theme-contract";
import {
  encodeSingleFreeTextAnswer,
  fireConfetti,
  formatAnswerDisplay,
  getStepValidationError,
  parseSingleAnswer,
} from "../_utils";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../_safe-html";

export const meta: ThemeMeta = {
  id: "plushie-cloud", name: "Plushie Cuddle", tagline: "Boneka beruang empuk & awan pastel manis",
  description: "A soft cloud nook with a squeezable bear mascot and a stitched keepsake tag.",
  moodTags: ["boneka", "imut", "hangat", "romantis"], previewColors: ["#FAF5FF", "#EC4899", "#4C1D95"], supportsPlayfulNo: true,
};
function PlushieOptionCard({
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
    <span className="mt-0.5 block min-w-0 max-w-full whitespace-pre-line text-xs font-normal leading-relaxed [overflow-wrap:anywhere]">
      {nodesWithoutLinks}
    </span>
  ) : null;

  if (links.length > 0) {
    return (
      <div
        className={`w-full min-w-0 overflow-hidden rounded-xl border ${
          selected ? "border-[#BE185D] bg-pink-100 text-[#831843]" : "border-purple-200 bg-white text-[#4C1D35]"
        }`}
      >
        <button
          type="button"
          aria-pressed={selected}
          disabled={disabled}
          onClick={onSelect}
          className={`min-h-[44px] w-full min-w-0 cursor-pointer px-3 py-2 text-left hover:bg-pink-50 focus-visible:outline focus-visible:outline-4 disabled:cursor-not-allowed disabled:opacity-50 ${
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
              className="inline-flex min-h-[44px] w-full items-center border-t border-dashed border-purple-200 px-3 py-2 text-xs font-bold text-[#4C1D95] underline hover:text-[#BE185D] focus-visible:outline focus-visible:outline-4 [overflow-wrap:anywhere]"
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
      className={`min-h-[44px] w-full min-w-0 cursor-pointer rounded-xl border px-3 py-2 text-left hover:bg-pink-50 focus-visible:outline focus-visible:outline-4 disabled:cursor-not-allowed disabled:opacity-50 ${
        selected ? "border-[#BE185D] bg-pink-100 font-bold text-[#831843]" : "border-purple-200 text-[#4C1D35]"
      }`}
    >
      {labelContent}
      {bodyContent}
    </button>
  );
}

function PlushieBearMascot({ sad, squish, onTap, ticket }: { sad:boolean; squish:boolean; onTap:()=>void; ticket:boolean }) {
 return <div className="relative mx-auto w-[210px] max-w-full" aria-label="Plushie bear mascot"><svg viewBox="0 0 220 220" className={`w-full drop-shadow-[0_8px_0_rgba(76,29,149,.12)] ${squish?"datein-pl-squish":""}`} role="img" aria-label="A stitched teddy bear with a heart patch" xmlns="http://www.w3.org/2000/svg">
   <g className="datein-pl-ears"><circle cx="56" cy="55" r="31" fill="#C98766"/><circle cx="56" cy="55" r="18" fill="#F4C5B2"/><circle cx="164" cy="55" r="31" fill="#C98766"/><circle cx="164" cy="55" r="18" fill="#F4C5B2"/></g>
   <ellipse cx="110" cy="137" rx="67" ry="70" fill="#D99A78"/><ellipse cx="110" cy="148" rx="42" ry="48" fill="#F1C7A9"/><path d="M80 117q10 8 20 0m20 0q10 8 20 0" fill="none" stroke="#8B4B3D" strokeWidth="2" strokeDasharray="3 4"/>
   <circle cx="110" cy="83" r="56" fill="#D99A78"/><ellipse cx="110" cy="96" rx="31" ry="22" fill="#F5D7BE"/><ellipse cx="110" cy="91" rx="7" ry="5" fill="#4C1D35"/>
   {sad?<><path d="M84 76q7 8 14 0m28 0q7 8 14 0" fill="none" stroke="#4C1D35" strokeWidth="5" strokeLinecap="round"/><path d="M72 91q-8 12 0 19 8-7 0-19zm76 0q-8 12 0 19 8-7 0-19z" fill="#67B7E1"/></>:<><ellipse cx="91" cy="75" rx="5" ry="7" fill="#4C1D35" className="datein-pl-blink"/><ellipse cx="129" cy="75" rx="5" ry="7" fill="#4C1D35" className="datein-pl-blink"/></>}
   <circle cx="70" cy="93" r="9" fill="#EA7891" opacity=".75"/><circle cx="150" cy="93" r="9" fill="#EA7891" opacity=".75"/>
   <path d="M96 103q14 16 28 0" fill="none" stroke="#8B4B3D" strokeWidth="3" strokeLinecap="round"/>
   <path d="M110 130l8 8 10-2-2 10 7 8-10 3-5 9-8-7-10 1 2-10-6-8 10-3z" fill="#BE185D"/><path d="M81 144q29 17 58 0" fill="none" stroke="#A86952" strokeWidth="2" strokeDasharray="3 4"/>
   {ticket&&<g transform="translate(161 152) scale(.48)"><circle cx="42" cy="40" r="31" fill="#EEE1D8"/><circle cx="21" cy="16" r="11" fill="#EEE1D8"/><circle cx="63" cy="16" r="11" fill="#EEE1D8"/><ellipse cx="42" cy="46" rx="15" ry="12" fill="#F5C5D2"/><circle cx="35" cy="36" r="3" fill="#4C1D35"/><circle cx="49" cy="36" r="3" fill="#4C1D35"/><path d="M36 47q6 7 12 0" fill="none" stroke="#831843" strokeWidth="2"/></g>}
 </svg><button type="button" onClick={onTap} aria-label="Give the teddy bear a cuddle" className="absolute inset-0 min-h-[44px] w-full cursor-pointer rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#4C1D95]" /></div>;
}
const css=`@keyframes datein-pl-cloud{0%,100%{transform:translateX(0)}50%{transform:translateX(13px)}}@keyframes datein-pl-squish{0%,100%{transform:scale(1,1)}35%{transform:scale(1.08,.88)}65%{transform:scale(.96,1.06)}}@keyframes datein-pl-ear{0%,100%{transform:rotate(0)}40%{transform:rotate(-6deg)}75%{transform:rotate(4deg)}}@keyframes datein-pl-blink{0%,46%,52%,100%{transform:scaleY(1)}49%{transform:scaleY(.12)}}@keyframes datein-pl-pop{0%{transform:translateY(8px) scale(.5);opacity:0}30%{opacity:1}100%{transform:translateY(-24px) scale(1);opacity:0}}.datein-pl-cloud{animation:datein-pl-cloud 7s ease-in-out infinite}.datein-pl-squish{animation:datein-pl-squish .55s cubic-bezier(.2,.8,.25,1)}.datein-pl-ears{transform-origin:110px 70px;animation:datein-pl-ear 3.5s ease-in-out infinite}.datein-pl-blink{transform-box:fill-box;transform-origin:center;animation:datein-pl-blink 4.8s infinite}.datein-pl-pop{animation:datein-pl-pop .9s ease-out forwards}@media(prefers-reduced-motion:reduce){.datein-pl-cloud,.datein-pl-squish,.datein-pl-ears,.datein-pl-blink,.datein-pl-pop{animation:none!important}}`;

export const ThemeComponent: React.FC<ThemeComponentProps> = p => {
 const {title,config,answers,respondentName,onChangeAnswer,onChangeRespondentName,onSubmit,isSubmitting,isSubmitted,submitError,isPreview=false}=p;
 const [stage,setStage]=useState<"opener"|"form">("opener"); const [sad,setSad]=useState(false); const [squish,setSquish]=useState(false); const [hearts,setHearts]=useState(0); const [noAttempts,setNoAttempts]=useState(0); const [error,setError]=useState(""); const [previewDone,setPreviewDone]=useState(false); const celebrated=useRef(false);
 const showTicket=isSubmitted||(isPreview&&previewDone);
 const noOffsets=[{x:32,y:-16},{x:-34,y:14},{x:24,y:18},{x:-26,y:-14},{x:38,y:4}];
 const noOffset=noAttempts>0?noOffsets[(noAttempts-1)%noOffsets.length]:{x:0,y:0};
 const handleNo=()=>{setSad(true);if(config.playfulNoButton)setNoAttempts(n=>n+1);else cuddle();};
 useEffect(()=>{if(showTicket&&!celebrated.current){celebrated.current=true;fireConfetti({colors:["#EC4899","#C084FC","#F9A8D4","#FDE047"]});}if(!showTicket)celebrated.current=false;},[showTicket]);
 const cuddle=()=>{setSquish(false);requestAnimationFrame(()=>setSquish(true));setHearts(n=>n+1);setTimeout(()=>setSquish(false),600);};
 const pick=(id:string,v:string|string[]|number)=>{onChangeAnswer(id,v);cuddle();};
 const multi=(s:InviteStep,id:string)=>{const old=Array.isArray(answers[s.id])?answers[s.id] as string[]:[];if(old.includes(id))pick(s.id,old.filter(x=>x!==id));else if(s.max===undefined||old.length<s.max)pick(s.id,[...old,id]);};
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (config.askRespondentName && !respondentName.trim()) {
      setError("Ceritakan dulu siapa yang datang!");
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
  const bear = <PlushieBearMascot sad={sad} squish={squish} ticket={showTicket} onTap={cuddle} />;
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF5FF] text-[#4C1D35] antialiased">
      <style>{css}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        <svg className="datein-pl-cloud absolute left-[-24px] top-14 w-36 text-white" viewBox="0 0 150 70">
          <path d="M20 57a22 22 0 0 1 0-44 29 29 0 0 1 54-1 25 25 0 0 1 49 13 18 18 0 0 1 1 36z" fill="currentColor" />
        </svg>
        <svg className="datein-pl-cloud absolute right-[-35px] top-64 w-40 text-[#F1E5FC]" style={{ animationDelay: "-3s" }} viewBox="0 0 150 70">
          <path d="M20 57a22 22 0 0 1 0-44 29 29 0 0 1 54-1 25 25 0 0 1 49 13 18 18 0 0 1 1 36z" fill="currentColor" />
        </svg>
      </div>
      <main className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-7">
        {isPreview && (
          <p className="mb-3 border border-[#4C1D95] bg-white px-3 py-2 text-center text-sm font-semibold text-[#4C1D95]">
            Preview: jawaban tidak dikirim
          </p>
        )}
        {showTicket ? (
          <section aria-label="Plushie Memory Tag" className="border-2 border-dashed border-[#831843] bg-white p-5 shadow-[0_5px_0_#E9C6D6]">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-[#831843]">PLUSHIE MEMORY TAG</p>
              <h1 className="mt-1 text-2xl font-black text-[#4C1D95]">{config.ticketTitle || "A cuddle to remember"}</h1>
              <div className="mt-3">{bear}</div>
              {respondentName.trim() && <p className="font-semibold">For {respondentName}</p>}
            </div>
            <dl className="mt-4 divide-y divide-dashed divide-pink-200">
              {config.steps.map((s) => (
                <div key={s.id} className="py-2">
                  <dt className="text-xs font-semibold text-[#831843]">{s.label}</dt>
                  <dd className="break-words font-semibold text-[#4C1D35]">{formatAnswerDisplay(s, answers)}</dd>
                </div>
              ))}
            </dl>
            {config.ticketFooter && (
              <div className="mt-3 text-center text-sm [overflow-wrap:anywhere]">{renderSafeHtml(config.ticketFooter)}</div>
            )}
            {isPreview && (
              <button
                type="button"
                onClick={() => {
                  setPreviewDone(false);
                  setStage("opener");
                }}
                className="mt-4 min-h-[44px] w-full cursor-pointer rounded-xl bg-[#4C1D95] px-3 text-sm font-bold text-white hover:bg-[#381276] focus-visible:outline focus-visible:outline-4"
              >
                Cuddle again
              </button>
            )}
          </section>
        ) : stage === "opener" ? (
          <section className="rounded-[2rem] border border-[#E8D6EB] bg-white/95 p-5 text-center shadow-[0_6px_0_#E9C6D6]">
            <p className="text-sm font-bold text-[#831843]">{title}</p>
            <h1 className="mt-2 text-2xl font-black leading-tight text-[#4C1D95]">{config.openerTitle}</h1>
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">
              {renderSafeHtml(config.openerMessage)}
            </div>
            <div className="relative my-3">
              {bear}
              {hearts > 0 && (
                <span key={hearts} className="datein-pl-pop pointer-events-none absolute right-7 top-5 text-2xl text-[#BE185D]" aria-hidden="true">
                  ♥
                </span>
              )}
            </div>
            {sad && (
              <p role="status" className="mx-auto mb-3 w-fit rounded-2xl bg-pink-100 px-3 py-2 text-sm font-bold text-[#831843]">
                {hearts % 2 ? "Bonekanya sedih nih..." : "Peluk dulu dong~ 🧸"}
              </p>
            )}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setStage("form")}
                className="min-h-[44px] w-full cursor-pointer rounded-2xl border-b-4 border-[#BE185D] bg-[#BE185D] px-4 py-3 font-bold text-[#FAF5FF] transition hover:bg-[#9D174D] active:translate-y-1 active:border-b-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#4C1D95] motion-reduce:transition-none"
              >
                {config.yesLabel || "Let's cuddle & plan"}
              </button>
              {config.noLabel && (
                <button
                  type="button"
                  onMouseEnter={config.playfulNoButton ? handleNo : undefined}
                  onClick={handleNo}
                  style={{
                    transform: config.playfulNoButton && noAttempts > 0 ? `translate(${noOffset.x}px, ${noOffset.y}px)` : undefined,
                  }}
                  className="min-h-[44px] w-full cursor-pointer rounded-2xl border-2 border-[#4C1D95] bg-[#FAF5FF] px-4 py-2 font-semibold text-[#4C1D95] transition-transform duration-200 motion-reduce:transition-none hover:bg-purple-100 focus-visible:outline focus-visible:outline-4"
                >
                  {config.noLabel}
                </button>
              )}
            </div>
          </section>
        ) : (
          <form noValidate onSubmit={submit} className="space-y-4 rounded-[2rem] border border-[#E8D6EB] bg-white p-5 shadow-[0_6px_0_#E9C6D6]">
            <header className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#831843]">OUR LITTLE PLAN</p>
                <h1 className="text-xl font-black text-[#4C1D95]">{config.openerTitle}</h1>
              </div>
              <button
                type="button"
                onClick={() => setStage("opener")}
                className="min-h-[44px] cursor-pointer rounded-xl px-3 text-sm font-semibold text-[#4C1D95] hover:bg-purple-50 focus-visible:outline focus-visible:outline-4"
              >
                Back
              </button>
            </header>
            {config.askRespondentName && (
              <label className="block text-sm font-bold text-[#4C1D35]">
                Your name
                <input
                  value={respondentName}
                  onChange={(e) => onChangeRespondentName(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-purple-300 px-3 text-[#4C1D35] focus-visible:outline focus-visible:outline-4"
                />
              </label>
            )}
            {config.steps.map((s) => {
              const v = answers[s.id];
              const min = s.type === "rating" ? (s.min ?? 1) : 1;
              const max = s.max ?? 5;
              return (
                <fieldset key={s.id} className="min-w-0 space-y-2">
                  <legend className="font-bold text-[#4C1D35]">
                    {s.label}
                    {s.required ? " *" : ""}
                  </legend>
                  {s.description && (
                    <div className="whitespace-pre-line text-sm text-[#4C1D35] [overflow-wrap:anywhere]">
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
                            <PlushieOptionCard
                              option={o}
                              selected={selected}
                              onSelect={() => {
                                if (o.allowFreeText) {
                                  if (!selected) {
                                    pick(s.id, encodeSingleFreeTextAnswer(o.id, ""));
                                  } else {
                                    cuddle();
                                  }
                                } else {
                                  pick(s.id, o.id);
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
                                className="min-h-[44px] w-full rounded-xl border border-purple-300 bg-white px-3 text-sm text-[#4C1D35] focus-visible:outline focus-visible:outline-4"
                              />
                            )}
                          </div>
                        );
                      });
                    })()}
                  {s.type === "multi" && (
                    <>
                      <p className="text-xs">
                        {s.min ? `Pick at least ${s.min}` : ""}
                        {s.max ? ` · Up to ${s.max}` : ""}
                      </p>
                      {(s.options ?? []).map((o) => {
                        const sel = Array.isArray(v) && v.includes(o.id);
                        const disabled = !sel && s.max !== undefined && Array.isArray(v) && v.length >= s.max;
                        return (
                          <PlushieOptionCard
                            key={o.id}
                            option={o}
                            selected={sel}
                            disabled={disabled}
                            prefix={sel ? "♥" : "♡"}
                            onSelect={() => multi(s, o.id)}
                          />
                        );
                      })}
                    </>
                  )}
                  {s.type === "text" && (
                    <textarea
                      rows={3}
                      value={typeof v === "string" ? v : ""}
                      placeholder={s.placeholder || "Write a little note..."}
                      onChange={(e) => pick(s.id, e.target.value)}
                      className="w-full rounded-xl border border-purple-200 p-3 text-[#4C1D35] focus-visible:outline focus-visible:outline-4"
                    />
                  )}
                  {s.type === "datetime" && (
                    <input
                      type="datetime-local"
                      value={typeof v === "string" ? v : ""}
                      onChange={(e) => pick(s.id, e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-purple-200 p-2 text-[#4C1D35] focus-visible:outline focus-visible:outline-4"
                    />
                  )}
                  {s.type === "rating" && (
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: Math.max(1, max - min + 1) }, (_, i) => min + i).map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`Rate ${n}`}
                          aria-pressed={v === n}
                          onClick={() => pick(s.id, n)}
                          className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border border-purple-200 px-2 focus-visible:outline focus-visible:outline-4 ${
                            v === n ? "bg-[#831843] text-white" : "text-[#4C1D35] hover:bg-pink-50"
                          }`}
                        >
                          ♥ {n}
                        </button>
                      ))}
                    </div>
                  )}
                </fieldset>
              );
            })}
            {(error || submitError) && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-900">
                {error || submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] w-full cursor-pointer rounded-2xl border-b-4 border-[#BE185D] bg-[#BE185D] px-4 py-3 font-bold text-[#FAF5FF] hover:bg-[#9D174D] focus-visible:outline focus-visible:outline-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Saving our plan…" : "Save our date"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
export const themeDefinition: ThemeDefinition = {meta,Component:ThemeComponent};
export default ThemeComponent;
