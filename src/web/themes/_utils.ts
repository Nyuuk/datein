import {
  encodeSingleFreeTextAnswer,
  parseSingleAnswer,
  type AnswersMap,
  type InviteStep,
  type ParsedSingleAnswer,
} from "../../shared/theme-contract";

export { encodeSingleFreeTextAnswer, parseSingleAnswer, type ParsedSingleAnswer };

export function isStepAnswered(step: InviteStep, answers: AnswersMap): boolean {
  const val = answers[step.id];
  if (val === undefined || val === null) return false;
  if (step.type === "multi") {
    if (!Array.isArray(val)) return false;
    return val.length >= (step.min ?? 1);
  }
  if (step.type === "rating") return typeof val === "number" && !Number.isNaN(val);
  if (step.type === "single") {
    const parsed = parseSingleAnswer(val);
    if (!parsed || !parsed.optionId.trim()) return false;
    const matchedOpt = step.options?.find((o) => o.id === parsed.optionId);
    if (step.options && step.options.length > 0 && !matchedOpt) return false;
    if (matchedOpt?.allowFreeText || parsed.isFreeText) {
      return parsed.freeText.trim().length > 0;
    }
    return true;
  }
  return typeof val === "string" && val.trim().length > 0;
}

export function getStepValidationError(step: InviteStep, answers: AnswersMap): string | null {
  if (step.type === "multi") {
    const selected = Array.isArray(answers[step.id]) ? (answers[step.id] as string[]) : [];
    const min = step.min ?? 1;
    if (!step.required && selected.length === 0) return null;
    if (selected.length < min) return `Pilih minimal ${min} opsi pada "${step.label}".`;
    if (step.max !== undefined && selected.length > step.max)
      return `Maksimal ${step.max} opsi pada "${step.label}".`;
    return null;
  }
  if (step.type === "single") {
    const parsed = parseSingleAnswer(answers[step.id]);
    if (parsed && parsed.optionId.trim().length > 0) {
      const matchedOpt = step.options?.find((o) => o.id === parsed.optionId);
      if (step.options && step.options.length > 0 && !matchedOpt) {
        return `Pilihan untuk "${step.label}" tidak valid.`;
      }
      if (matchedOpt?.allowFreeText && parsed.freeText.trim().length === 0) {
        return `Mohon isi teks untuk opsi "${matchedOpt.label}" pada "${step.label}".`;
      }
      if (!matchedOpt?.allowFreeText && parsed.isFreeText) {
        return `Pilihan untuk "${step.label}" tidak valid.`;
      }
    }
  }
  if (step.required && !isStepAnswered(step, answers))
    return `Mohon lengkapi: "${step.label}".`;
  return null;
}

export function formatAnswerDisplay(step: InviteStep, answers: AnswersMap): string {
  const val = answers[step.id];
  if (val === undefined || val === null) return "Belum dijawab";
  if (step.type === "multi" && Array.isArray(val)) {
    if (val.length === 0) return "Belum dijawab";
    return val
      .map((id) => {
        const opt = step.options?.find((o) => o.id === id);
        return opt ? `${opt.emoji ? opt.emoji + " " : ""}${opt.label}` : id;
      })
      .join(", ");
  }
  if (step.type === "single") {
    const parsed = parseSingleAnswer(val);
    if (!parsed || !parsed.optionId.trim()) return "Belum dijawab";
    const opt = step.options?.find((o) => o.id === parsed.optionId);
    const optLabel = opt ? `${opt.emoji ? opt.emoji + " " : ""}${opt.label}` : null;
    if (parsed.isFreeText) {
      const text = parsed.freeText.trim();
      if (!optLabel) return text || "Lainnya";
      return text ? `${optLabel}: ${text}` : optLabel;
    }
    return optLabel ?? parsed.optionId;
  }
  if (step.type === "rating" && typeof val === "number") return `${val} / ${step.max ?? 5}`;
  return String(val);
}

export function fireConfetti(options?: { colors?: string[]; particleCount?: number }) {
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  import("canvas-confetti")
    .then((m) => {
      m.default({
        particleCount: options?.particleCount ?? 110,
        spread: 80,
        origin: { y: 0.55 },
        ...(options?.colors ? { colors: options.colors } : {}),
      });
    })
    .catch(() => {});
}

export function countAnsweredSteps(steps: InviteStep[], answers: AnswersMap): number {
  return steps.filter((step) => isStepAnswered(step, answers)).length;
}

export function getProgressPercent(steps: InviteStep[], answers: AnswersMap): number {
  if (steps.length === 0) return 100;
  return Math.round((countAnsweredSteps(steps, answers) / steps.length) * 100);
}
