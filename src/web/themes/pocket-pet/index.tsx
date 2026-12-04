import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  InviteStep,
  StepOption,
  ThemeComponentProps,
  ThemeDefinition,
  ThemeMeta,
} from "../../../shared/theme-contract";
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

export const meta: ThemeMeta = {
  id: "pocket-pet",
  name: "Pocket Pet",
  tagline: "Peliharaan virtual gemas yang ikut nemenin",
  description: "Konsol mini dengan Mochi si kucing dan Boba si shiba, teman mungil untuk ajakan kencan.",
  moodTags: ["pet", "interaktif", "gemas", "playful"],
  previewColors: ["#ECFDF5", "#10B981", "#064E3B"],
  supportsPlayfulNo: true,
};

type Pet = "mochi" | "boba";

function PetArt({ pet, sad, party }: { pet: Pet; sad: boolean; party: boolean }) {
  const cat = pet === "mochi";
  return (
    <svg viewBox="0 0 220 190" role="img" aria-label={cat ? "Mochi si kucing" : "Boba si shiba"} className="h-40 w-48 max-w-full overflow-visible sm:h-44">
      {party && <g className="datein-pet-sparkle" fill="#E11D48"><path d="M30 48l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M183 38l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>}
      <path className="datein-pet-wag" d={cat ? "M153 133 Q194 110 184 78 Q179 64 169 74" : "M156 130 Q191 121 184 94 Q178 80 167 90"} fill="none" stroke={cat ? "#B45309" : "#C2410C"} strokeWidth="13" strokeLinecap="round"/>
      {cat ? <g className="datein-pet-ears"><path d="M61 74 58 36 91 58M129 58l33-22-5 41" fill="#FBBF24" stroke="#92400E" strokeWidth="4" strokeLinejoin="round"/><path d="m66 58-1-12 14 9m55 3 13-10-2 14" fill="#FDA4AF"/></g> : <g className="datein-pet-ears"><path d="M64 72 52 32q-2-10 10-4l32 35m33 1 31-34q10-8 10 4l-9 44" fill="#C2410C" stroke="#7C2D12" strokeWidth="4" strokeLinejoin="round"/><path d="m61 43 23 23m69-1 18-20" stroke="#FDBA74" strokeWidth="8"/></g>}
      <ellipse cx="110" cy="112" rx="62" ry="55" fill={cat ? "#FDE68A" : "#FB923C"} stroke={cat ? "#92400E" : "#7C2D12"} strokeWidth="4"/>
      {!cat && <g fill="#FED7AA"><ellipse cx="75" cy="122" rx="21" ry="16"/><ellipse cx="145" cy="122" rx="21" ry="16"/><ellipse cx="110" cy="126" rx="25" ry="18"/></g>}
      <g fill="#1F2937"><ellipse cx="88" cy="103" rx="5" ry={sad ? 8 : 6}/><ellipse cx="132" cy="103" rx="5" ry={sad ? 8 : 6}/></g>
      {sad && <g fill="none" stroke="#1D4ED8" strokeWidth="2"><path d="M84 91l9 4m34-4-9 4"/></g>}
      <path d="M105 116q5-5 10 0-5 8-10 0" fill="#7C2D12"/><path d="M110 124q-8 9-14 0m14 0q8 9 14 0" fill="none" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round"/>
      {cat && <g stroke="#78350F" strokeWidth="1.8" strokeLinecap="round"><path d="M70 119 43 114m29 12-29 3m105-10 29-5m-28 12 29 4"/></g>}
      {!cat && <g><path d="M83 150q27 17 54 0" fill="none" stroke="#92400E" strokeWidth="5"/><circle cx="110" cy="159" r="8" fill="#FBBF24" stroke="#854D0E" strokeWidth="2"/></g>}
      {party && <g transform="translate(109 51)"><path d="M-19 14 0-22 19 14z" fill="#E11D48" stroke="#881337" strokeWidth="2"/><circle cy="-22" r="4" fill="#FBBF24"/><path d="M-14 5h28" stroke="#fff" strokeWidth="4"/></g>}
    </svg>
  );
}

function PetOptionCard({
  option,
  selected,
  disabled = false,
  onSelect,
}: {
  option: StepOption;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  const { nodesWithoutLinks, hasBodyContent, links } = extractLinksFromSafeHtml(option.description ?? "");
  const labelContent = (
    <span className="block min-w-0 max-w-full [overflow-wrap:anywhere]">
      {option.emoji && <span aria-hidden="true">{option.emoji} </span>}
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
        className={`w-full min-w-0 overflow-hidden rounded-xl border-2 ${
          selected ? "border-emerald-900 bg-emerald-100" : "border-emerald-700 bg-white"
        }`}
      >
        <button
          type="button"
          aria-pressed={selected}
          disabled={disabled}
          onClick={onSelect}
          className={`min-h-[44px] w-full min-w-0 cursor-pointer px-3 py-2 text-left text-sm font-semibold text-emerald-950 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 ${
            selected ? "" : "hover:bg-emerald-50"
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
              className="inline-flex min-h-[44px] w-full items-center border-t border-dashed border-emerald-700/30 px-3 py-2 text-xs font-bold text-emerald-900 underline hover:text-rose-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 [overflow-wrap:anywhere]"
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
      className={`min-h-[44px] w-full min-w-0 cursor-pointer rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold text-emerald-950 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 ${
        selected ? "border-emerald-900 bg-emerald-100" : "border-emerald-700 bg-white hover:bg-emerald-50"
      }`}
    >
      {labelContent}
      {bodyContent}
    </button>
  );
}

export const ThemeComponent: React.FC<ThemeComponentProps> = ({
  title, config, answers, respondentName, onChangeAnswer, onChangeRespondentName,
  onSubmit, isSubmitting, isSubmitted, submitError, isPreview = false,
}) => {
  const [stage, setStage] = useState<"opener" | "form">("opener");
  const [pet, setPet] = useState<Pet>("mochi");
  const [pets, setPets] = useState(0);
  const [pop, setPop] = useState(0);
  const [noAttempts, setNoAttempts] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewSubmitted, setPreviewSubmitted] = useState(false);
  const confettiFired = useRef(false);
  const showTicket = isSubmitted || (isPreview && previewSubmitted);
  const progress = getProgressPercent(config.steps, answers);
  const bubble = ["Kok pencet itu sih? 🥺", "Eits meleset! Pet-nya sedih~", "Klik tombol satunya yuk!"][Math.min(noAttempts - 1, 2)];
  const offsets = useMemo(() => [{ x: 28, y: -18 }, { x: -30, y: 14 }, { x: 18, y: 20 }, { x: -24, y: -16 }, { x: 32, y: 6 }], []);
  const offset = config.playfulNoButton && noAttempts > 0 ? offsets[(noAttempts - 1) % offsets.length] : { x: 0, y: 0 };
  const handleNo = () => { if (config.playfulNoButton) setNoAttempts((n) => n + 1); }; 

  useEffect(() => {
    if (showTicket && !confettiFired.current) {
      confettiFired.current = true;
      fireConfetti({ colors: ["#10B981", "#F43F5E", "#FBBF24", "#34D399"] });
    }
    if (!showTicket) confettiFired.current = false;
  }, [showTicket]);

  const toggleMulti = (step: InviteStep, id: string) => {
    const selected = Array.isArray(answers[step.id]) ? answers[step.id] as string[] : [];
    if (selected.includes(id)) onChangeAnswer(step.id, selected.filter((item) => item !== id));
    else if (step.max === undefined || selected.length < step.max) onChangeAnswer(step.id, [...selected, id]);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    if (config.askRespondentName && !respondentName.trim()) return setValidationError("Tulis namamu dulu, ya.");
    for (const step of config.steps) {
      const error = getStepValidationError(step, answers);
      if (error) return setValidationError(error);
    }
    if (isPreview) setPreviewSubmitted(true);
    else await onSubmit();
  };

  const petArea = (sad = false, party = false) => (
    <div className="relative flex min-h-[174px] flex-col items-center justify-center">
      {sad && bubble && <p className="absolute top-0 z-10 max-w-[90%] rounded-xl border border-emerald-800 bg-white px-3 py-2 text-center text-sm font-semibold text-emerald-950 shadow-sm" role="status">{bubble}</p>}
      {pop > 0 && <span key={pop} className="datein-pet-pop absolute right-5 top-8 z-10 text-lg font-black text-rose-700" aria-live="polite">+1 ♥</span>}
      <button type="button" aria-label={`Elus ${pet === "mochi" ? "Mochi" : "Boba"}`} onClick={() => { setPets((n) => n + 1); setPop((n) => n + 1); }} className="min-h-[44px] cursor-pointer rounded-2xl px-2 py-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-rose-700 active:scale-95">
        <div key={pop} className={pop > 0 ? "datein-pet-happy" : undefined}>
          <PetArt pet={pet} sad={sad} party={party}/>
          <span className="block text-xs font-bold text-emerald-950">Tap to Pet!</span>
        </div>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#ECFDF5] px-3 py-6 text-emerald-950 antialiased" style={{ backgroundImage: "radial-gradient(#A7F3D0 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
      <style>{`
        @keyframes datein-pet-wag { 0%,100%{transform:rotate(0)} 50%{transform:rotate(12deg)} }
        @keyframes datein-pet-happy { 0%,100%{transform:translateY(0)} 40%{transform:translateY(-13px)} 70%{transform:translateY(2px)} }
        @keyframes datein-pet-pop { 0%{opacity:0;transform:translateY(8px) scale(.8)} 20%{opacity:1} 100%{opacity:0;transform:translateY(-35px) scale(1.1)} }
        @keyframes datein-pet-sparkle { 0%,100%{opacity:.7;transform:scale(.9)} 50%{opacity:1;transform:scale(1.1)} }
        @keyframes datein-pet-reveal { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .datein-pet-reveal{animation:datein-pet-reveal .3s ease-out both}
        .datein-pet-wag{transform-origin:170px 120px;animation:datein-pet-wag 1.2s ease-in-out infinite}
        .datein-pet-happy{animation:datein-pet-happy .55s ease-out}
        .datein-pet-pop{animation:datein-pet-pop 1s ease-out forwards}
        .datein-pet-sparkle{transform-origin:center;animation:datein-pet-sparkle 1.3s ease-in-out infinite}
        @media(prefers-reduced-motion:reduce){.datein-pet-wag,.datein-pet-happy,.datein-pet-pop,.datein-pet-sparkle,.datein-pet-reveal{animation:none!important;transition:none!important}}
      `}</style>
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col justify-center">
        {isPreview && <p className="mb-3 rounded-lg border border-amber-700 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-950">Mode Preview, jawaban tidak dikirim</p>}
        {showTicket ? (
          <section key="ticket" aria-label="Best Day Pass" className="datein-pet-reveal rounded-[2rem] border-2 border-[#065F46] bg-white p-5 shadow-[0_5px_0_#065F46]">
            <div className="mb-4 flex items-center justify-between"><span className="text-sm font-extrabold text-emerald-950">BEST DAY PASS!</span><span className="h-3 w-3 rounded-full bg-[#E11D48]" aria-label="Tiket aktif"/></div>
            <div className="rounded-2xl border-2 border-dashed border-emerald-700 bg-[#F0FDF4] p-3 text-center">{petArea(false, true)}<h1 className="text-2xl font-black text-emerald-950">{config.ticketTitle || "Best Day Pass!"}</h1><p className="mt-1 text-sm text-emerald-900">{respondentName.trim() ? `Untuk ${respondentName}` : title}</p></div>
            <dl className="mt-4 divide-y divide-emerald-200">{config.steps.map((step) => <div key={step.id} className="py-2"><dt className="text-xs font-semibold text-emerald-800">{step.label}</dt><dd className="break-words text-sm font-bold text-emerald-950">{formatAnswerDisplay(step, answers)}</dd></div>)}</dl>
            {config.ticketFooter && <div className="mt-3 text-center text-sm text-emerald-900 [overflow-wrap:anywhere]">{renderSafeHtml(config.ticketFooter)}</div>}
            {isPreview && <button type="button" onClick={() => { setPreviewSubmitted(false); setStage("opener"); setPets(0); }} className="mt-4 min-h-[44px] w-full cursor-pointer rounded-xl border-2 border-emerald-800 bg-white font-bold hover:bg-emerald-50 active:bg-emerald-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700">Ulangi Preview</button>}
          </section>
        ) : stage === "opener" ? (
          <section key={stage} className="datein-pet-reveal rounded-[2rem] border-2 border-[#065F46] bg-white p-4 shadow-[0_5px_0_#065F46]">
            <header className="flex items-center justify-between px-1"><span className="text-sm font-black tracking-wide text-emerald-950">POCKET PET</span><span className="flex items-center gap-2 text-xs font-semibold text-emerald-900"><i className="h-2.5 w-2.5 rounded-full bg-[#E11D48]"/>READY</span></header>
            <div className="mt-3 rounded-[1.5rem] border-2 border-emerald-800 bg-[#F0FDF4] p-3">
              <div className="mb-2 grid grid-cols-2 gap-2"><button type="button" aria-pressed={pet === "mochi"} onClick={() => setPet("mochi")} className={`min-h-[44px] cursor-pointer rounded-xl border-2 px-2 text-xs font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 ${pet === "mochi" ? "border-emerald-900 bg-emerald-800 text-white" : "border-emerald-700 bg-white text-emerald-950 hover:bg-emerald-100"}`}>Mochi (Kucing)</button><button type="button" aria-pressed={pet === "boba"} onClick={() => setPet("boba")} className={`min-h-[44px] cursor-pointer rounded-xl border-2 px-2 text-xs font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 ${pet === "boba" ? "border-emerald-900 bg-emerald-800 text-white" : "border-emerald-700 bg-white text-emerald-950 hover:bg-emerald-100"}`}>Boba (Shiba)</button></div>
              {petArea(noAttempts > 0)}
              <div className="mt-1 flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs font-bold text-emerald-950"><span>♡ Kasih sayang</span><span aria-live="polite">{pets}</span></div>
            </div>
            {config.openerEmoji && <p className="mt-4 text-center text-3xl" aria-hidden="true">{config.openerEmoji}</p>}
            <p className="mt-3 text-center text-xs font-bold text-emerald-800">{title}</p><h1 className="mt-1 text-center text-2xl font-black leading-tight text-emerald-950">{config.openerTitle}</h1><div className="mt-2 whitespace-pre-line text-center text-sm leading-relaxed text-emerald-900 [overflow-wrap:anywhere]">{renderSafeHtml(config.openerMessage)}</div>
            <div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => setStage("form")} className="min-h-[44px] cursor-pointer rounded-xl bg-[#065F46] px-2 text-sm font-bold text-white transition hover:bg-emerald-900 active:scale-[.98] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-rose-700">{config.yesLabel || "Yuk, mau!"}</button>{config.noLabel && <button type="button" onMouseEnter={config.playfulNoButton ? () => setNoAttempts((n) => n + 1) : undefined} onClick={handleNo} style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }} className={`min-h-[44px] cursor-pointer rounded-xl border-2 border-emerald-700 bg-white px-2 text-sm font-bold text-emerald-950 transition-transform hover:bg-emerald-50 active:bg-emerald-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 motion-reduce:transition-none ${config.playfulNoButton ? "z-10" : ""}`} >{config.noLabel}</button>}</div>
          </section>
        ) : (
          <form key={stage} onSubmit={submit} noValidate className="datein-pet-reveal rounded-[2rem] border-2 border-[#065F46] bg-white p-5 shadow-[0_5px_0_#065F46]">
            <header className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold text-emerald-800">{title}</p><h1 className="text-xl font-black text-emerald-950">Pet Happiness Meter</h1></div><button type="button" onClick={() => setStage("opener")} className="min-h-[44px] cursor-pointer rounded-lg px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700">Kembali</button></header>
            <div className="mt-3" aria-label={`${progress}% terjawab`}><div className="mb-1 flex justify-between text-xs font-bold text-emerald-900"><span>Bahagia: {progress}%</span><span>{countAnsweredSteps(config.steps, answers)}/{config.steps.length}</span></div><div className="h-3 overflow-hidden rounded-full border border-emerald-800 bg-emerald-100"><div className="h-full bg-emerald-700 transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }}/></div></div>
            {config.askRespondentName && <div className="mt-4"><label htmlFor="pocket-pet-name" className="mb-1 block text-sm font-bold text-emerald-950">Namamu</label><input id="pocket-pet-name" value={respondentName} onChange={(e) => onChangeRespondentName(e.target.value)} placeholder="Tulis namamu" className="min-h-[44px] w-full rounded-xl border-2 border-emerald-700 px-3 text-sm text-emerald-950 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700"/></div>}
            <div className="mt-4 space-y-4">{config.steps.map((step) => {
              const value = answers[step.id]; const min = step.min ?? 1; const max = step.max ?? 5;
              return <fieldset key={step.id} className="min-w-0 space-y-2"><legend className="text-sm font-bold text-emerald-950">{step.label}{step.required && <span className="text-rose-700"> *</span>}</legend>{step.description && <div className="whitespace-pre-line text-xs leading-relaxed text-emerald-900 [overflow-wrap:anywhere]">{renderSafeHtml(step.description)}</div>}
                {step.type === "single" && (() => {
                  const parsed = parseSingleAnswer(value);
                  return (
                    <div className="space-y-2">
                      {(step.options ?? []).map((opt) => {
                        const selected = parsed?.optionId === opt.id;
                        return (
                          <div key={opt.id} className="space-y-2">
                            <PetOptionCard
                              option={opt}
                              selected={selected}
                              onSelect={() => {
                                if (opt.allowFreeText) {
                                  if (!selected) {
                                    onChangeAnswer(step.id, encodeSingleFreeTextAnswer(opt.id, ""));
                                  }
                                } else {
                                  onChangeAnswer(step.id, opt.id);
                                }
                              }}
                            />
                            {opt.allowFreeText && selected && (
                              <input
                                type="text"
                                aria-label={`Isian untuk ${opt.label}`}
                                placeholder={opt.freeTextPlaceholder || "Tulis jawabanmu di sini..."}
                                value={parsed?.freeText ?? ""}
                                onChange={(e) => onChangeAnswer(step.id, encodeSingleFreeTextAnswer(opt.id, e.target.value))}
                                className="min-h-[44px] w-full rounded-xl border-2 border-emerald-700 bg-white px-3 text-sm text-emerald-950 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                {step.type === "multi" && <><p className="text-xs text-emerald-900">Pilih {step.min ?? 1}{step.max ? ` sampai ${step.max}` : " atau lebih"}</p><div className="space-y-2">{(step.options ?? []).map((opt) => { const selected = Array.isArray(value) && value.includes(opt.id); const disabled = !selected && step.max !== undefined && Array.isArray(value) && value.length >= step.max; return <PetOptionCard key={opt.id} option={opt} selected={!!selected} disabled={disabled} onSelect={() => toggleMulti(step, opt.id)} />; })}</div></>}
                {step.type === "text" && <textarea rows={3} value={typeof value === "string" ? value : ""} onChange={(e) => onChangeAnswer(step.id, e.target.value)} placeholder={step.placeholder || "Tulis jawabanmu"} className="w-full rounded-xl border-2 border-emerald-700 p-3 text-sm text-emerald-950 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700"/>}
                {step.type === "datetime" && <input aria-label={step.label} type="datetime-local" value={typeof value === "string" ? value : ""} onChange={(e) => onChangeAnswer(step.id, e.target.value)} className="min-h-[44px] w-full rounded-xl border-2 border-emerald-700 px-3 text-sm text-emerald-950 focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700"/>}
                {step.type === "rating" && <div className="flex flex-wrap gap-2">{Array.from({ length: Math.max(1, max - min + 1) }, (_, i) => min + i).map((n) => <button key={n} type="button" aria-pressed={value === n} onClick={() => onChangeAnswer(step.id, n)} className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-rose-700 ${value === n ? "border-emerald-900 bg-emerald-800 text-white" : "border-emerald-700 bg-white text-emerald-950 hover:bg-emerald-50"}`}>{n}</button>)}</div>}
              </fieldset>;
            })}</div>
            {(validationError || submitError) && <p role="alert" className="mt-4 rounded-xl border-2 border-rose-800 bg-rose-50 p-3 text-sm font-semibold text-rose-950">{validationError || submitError}</p>}
            <button type="submit" disabled={isSubmitting} className="mt-5 min-h-[44px] w-full cursor-pointer rounded-xl bg-[#065F46] px-4 font-bold text-white transition hover:bg-emerald-900 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-rose-700">{isSubmitting ? "Mengirim..." : "Kirim Jawaban"}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export const themeDefinition: ThemeDefinition = { meta, Component: ThemeComponent };
export default ThemeComponent;
