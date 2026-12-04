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
