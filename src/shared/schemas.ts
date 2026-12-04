import { z } from "zod";
import { THEME_IDS, parseSingleAnswer } from "./theme-contract";

const RESERVED_SLUGS = new Set([
  "api", "create", "edit", "dashboard", "auth", "admin",
  "login", "logout", "d", "public", "static", "assets",
]);

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{2,62}[a-z0-9]$/, {
    message:
      "Slug harus 4–64 karakter, hanya huruf kecil, angka, dan tanda hubung, serta tidak boleh diawali/diakhiri tanda hubung.",
  })
  .refine((slug) => !RESERVED_SLUGS.has(slug), {
    message: "Slug menggunakan kata yang dicadangkan sistem.",
  });

export const themeIdSchema = z.enum(THEME_IDS);

export const stepOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  emoji: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  allowFreeText: z.boolean().optional(),
  freeTextPlaceholder: z.string().optional(),
});

export const inviteStepSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(["single", "multi", "text", "datetime", "rating"]),
    label: z.string().min(1),
    description: z.string().optional(),
    required: z.boolean().optional(),
    placeholder: z.string().optional(),
    options: z.array(stepOptionSchema).optional(),
    min: z.number().int().optional(),
    max: z.number().int().optional(),
  })
  .superRefine((step, ctx) => {
    if (step.type === "single" || step.type === "multi") {
      if (!step.options || step.options.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Step bertipe '${step.type}' wajib memiliki minimal 1 opsi.`,
          path: ["options"],
        });
      }
    }

    if (step.type !== "single" && step.options?.some((opt) => opt.allowFreeText)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Opsi free text hanya didukung pada langkah pilihan tunggal.",
        path: ["options"],
      });
    }

    if (step.type === "multi") {
      const min = step.min ?? 1;
      const max = step.max;
      if (max !== undefined && min > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nilai 'min' tidak boleh lebih besar dari 'max'.",
          path: ["min"],
        });
      }
    }

    if (step.type === "rating") {
      const min = step.min ?? 1;
      const max = step.max ?? 5;
      if (min > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nilai 'min' tidak boleh lebih besar dari 'max' pada rating.",
          path: ["min"],
        });
      }
    }
  });

const MAX_CONFIG_BYTES = 65536;

export const inviteConfigSchema = z
  .object({
    openerTitle: z.string().min(1),
    openerMessage: z.string().min(1),
    openerEmoji: z.string().optional(),
    yesLabel: z.string().optional(),
    noLabel: z.string().optional(),
    playfulNoButton: z.boolean().optional(),
    askRespondentName: z.boolean().optional(),
    ticketTitle: z.string().optional(),
    ticketFooter: z.string().optional(),
    steps: z.array(inviteStepSchema).min(1).max(20),
    customMeta: z.record(z.unknown()).optional(),
  })
  .superRefine((config, ctx) => {
    const ids = config.steps.map((s) => s.id);
    const unique = new Set(ids);
    if (unique.size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Setiap step harus memiliki id yang unik.",
        path: ["steps"],
      });
    }

    const bytes = new TextEncoder().encode(JSON.stringify(config)).length;
    if (bytes > MAX_CONFIG_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Ukuran config_json melebihi batas ${MAX_CONFIG_BYTES} bytes.`,
        path: [],
      });
    }
  });

export const createInviteSchema = z.object({
  slug: slugSchema,
  title: z.string().min(1).max(100),
  theme: themeIdSchema,
  config: inviteConfigSchema,
  isActive: z.boolean().optional().default(true),
});

export const updateInviteSchema = z.object({
  title: z.string().min(1).max(100),
  theme: themeIdSchema,
  config: inviteConfigSchema,
  isActive: z.boolean(),
});

export const answersMapSchema = z.record(
  z.string(),
  z.union([z.string(), z.array(z.string()), z.number()]),
);

const MAX_ANSWERS_BYTES = 32768;

export const submitResponseSchema = z
  .object({
    respondentName: z.string().max(100).optional(),
    answers: answersMapSchema,
  })
  .superRefine((data, ctx) => {
    const bytes = new TextEncoder().encode(JSON.stringify(data.answers)).length;
    if (bytes > MAX_ANSWERS_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Ukuran jawaban melebihi batas ${MAX_ANSWERS_BYTES} bytes.`,
        path: ["answers"],
      });
    }
  });

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type UpdateInviteInput = z.infer<typeof updateInviteSchema>;
export type SubmitResponseInput = z.infer<typeof submitResponseSchema>;

import type { InviteConfig, AnswersMap, InviteStep } from "./theme-contract";

export function validateAnswersAgainstConfig(
  config: InviteConfig,
  answers: AnswersMap,
  respondentName: string,
): { valid: boolean; error?: string } {
  if (config.askRespondentName && (!respondentName || respondentName.trim().length === 0)) {
    return { valid: false, error: "Nama responden wajib diisi." };
  }

  for (const step of config.steps) {
    const val = answers[step.id];
    const error = validateStepAnswer(step, val);
    if (error) return { valid: false, error };
  }

  return { valid: true };
}

function validateStepAnswer(
  step: InviteStep,
  val: string | string[] | number | undefined,
): string | null {
  const isEmpty =
    val === undefined ||
    val === null ||
    (typeof val === "string" && val.trim().length === 0) ||
    (Array.isArray(val) && val.length === 0);

  if (step.required && isEmpty) {
    return `Bagian "${step.label}" wajib diisi.`;
  }

  if (isEmpty) return null;

  if (step.type === "single") {
    const parsed = parseSingleAnswer(val);
    if (!parsed || parsed.optionId.trim().length === 0) {
      return `Pilihan untuk "${step.label}" tidak valid.`;
    }
    const matchedOpt = step.options?.find((o) => o.id === parsed.optionId);
    if (step.options && step.options.length > 0 && !matchedOpt) {
      return `Pilihan untuk "${step.label}" tidak valid.`;
    }
    if (matchedOpt?.allowFreeText) {
      if (parsed.freeText.trim().length === 0) {
        return `Mohon isi teks untuk opsi "${matchedOpt.label}" pada "${step.label}".`;
      }
    } else if (parsed.isFreeText) {
      return `Opsi "${matchedOpt?.label ?? parsed.optionId}" pada "${step.label}" tidak mendukung teks bebas.`;
    }
  }

  if (step.type === "multi") {
    if (!Array.isArray(val)) {
      return `Jawaban untuk "${step.label}" harus berupa array.`;
    }
    const validIds = (step.options ?? []).map((o) => o.id);
    for (const item of val) {
      if (validIds.length > 0 && !validIds.includes(item)) {
        return `Pilihan "${item}" tidak valid untuk "${step.label}".`;
      }
    }
    const min = step.min ?? 1;
    if (step.required && val.length < min) {
      return `Pilih minimal ${min} opsi untuk "${step.label}".`;
    }
    if (step.max !== undefined && val.length > step.max) {
      return `Maksimal ${step.max} opsi untuk "${step.label}".`;
    }
  }

  if (step.type === "text") {
    if (typeof val !== "string") {
      return `Jawaban untuk "${step.label}" harus berupa string.`;
    }
  }

  if (step.type === "datetime") {
    if (typeof val !== "string") {
      return `Jawaban untuk "${step.label}" harus berupa string.`;
    }
  }

  if (step.type === "rating") {
    if (typeof val !== "number" || Number.isNaN(val)) {
      return `Jawaban untuk "${step.label}" harus berupa angka.`;
    }
    const min = step.min ?? 1;
    const max = step.max ?? 5;
    if (val < min || val > max) {
      return `Nilai rating untuk "${step.label}" harus antara ${min} dan ${max}.`;
    }
  }

  return null;
}
