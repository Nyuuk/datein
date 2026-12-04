import { describe, it, expect } from "vitest";
import {
  slugSchema,
  inviteConfigSchema,
  submitResponseSchema,
  validateAnswersAgainstConfig,
} from "../src/shared/schemas";
import {
  encodeSingleFreeTextAnswer,
  parseSingleAnswer,
  FREE_TEXT_ANSWER_PREFIX,
  type InviteConfig,
  type AnswersMap,
} from "../src/shared/theme-contract";

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeConfig(overrides: Partial<InviteConfig> = {}): InviteConfig {
  return {
    openerTitle: "Test opener",
    openerMessage: "Test message",
    steps: [
      {
        id: "s1",
        type: "single",
        label: "Pilih satu",
        options: [{ id: "o1", label: "Opsi 1" }, { id: "o2", label: "Opsi 2" }],
      },
    ],
    ...overrides,
  };
}

function makeStep(overrides = {}) {
  return { id: crypto.randomUUID(), type: "single" as const, label: "Q", options: [{ id: "a", label: "A" }], ...overrides };
}

// ── slugSchema ───────────────────────────────────────────────────────────────

describe("slugSchema", () => {
  it("accepts valid 4-char slug", () => {
    expect(slugSchema.safeParse("abcd").success).toBe(true);
  });
  it("accepts valid slug with hyphens and numbers", () => {
    expect(slugSchema.safeParse("hello-world-123").success).toBe(true);
  });
  it("accepts 64-char slug (max)", () => {
    // 1 + 62 + 1 = 64
    const slug = "a" + "b".repeat(62) + "c";
    expect(slug.length).toBe(64);
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });
  it("rejects 3-char slug (too short)", () => {
    expect(slugSchema.safeParse("abc").success).toBe(false);
  });
  it("rejects single-char slug", () => {
    expect(slugSchema.safeParse("a").success).toBe(false);
  });
  it("rejects uppercase letters", () => {
    expect(slugSchema.safeParse("My-Slug").success).toBe(false);
  });
  it("rejects underscore", () => {
    expect(slugSchema.safeParse("my_slug").success).toBe(false);
  });
  it("rejects slug with space", () => {
    expect(slugSchema.safeParse("my slug").success).toBe(false);
  });
  it("rejects slug starting with hyphen", () => {
    expect(slugSchema.safeParse("-my-slug").success).toBe(false);
  });
  it("rejects slug ending with hyphen", () => {
    expect(slugSchema.safeParse("my-slug-").success).toBe(false);
  });
  it("rejects reserved word: edit", () => {
    expect(slugSchema.safeParse("edit").success).toBe(false);
  });
  it("rejects reserved word: create", () => {
    expect(slugSchema.safeParse("create").success).toBe(false);
  });
  it("rejects reserved word: dashboard", () => {
    expect(slugSchema.safeParse("dashboard").success).toBe(false);
  });
  it("rejects reserved word: admin", () => {
    expect(slugSchema.safeParse("admin").success).toBe(false);
  });
  it("rejects reserved word: login", () => {
    expect(slugSchema.safeParse("login").success).toBe(false);
  });
  it("rejects reserved word: logout", () => {
    expect(slugSchema.safeParse("logout").success).toBe(false);
  });
  it("rejects reserved word: public", () => {
    expect(slugSchema.safeParse("public").success).toBe(false);
  });
  it("rejects reserved word: static", () => {
    expect(slugSchema.safeParse("static").success).toBe(false);
  });
  it("rejects reserved word: assets", () => {
    expect(slugSchema.safeParse("assets").success).toBe(false);
  });
});

// ── inviteConfigSchema ───────────────────────────────────────────────────────

describe("inviteConfigSchema", () => {
  it("accepts valid config with 1 step", () => {
    expect(inviteConfigSchema.safeParse(makeConfig()).success).toBe(true);
  });

  it("accepts valid config with 20 steps (max)", () => {
    const steps = Array.from({ length: 20 }, (_, i) =>
      makeStep({ id: `step-${i}`, type: "text", label: `Q${i}` }),
    );
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(true);
  });

  it("rejects empty steps array", () => {
    expect(inviteConfigSchema.safeParse(makeConfig({ steps: [] })).success).toBe(false);
  });

  it("rejects > 20 steps", () => {
    const steps = Array.from({ length: 21 }, (_, i) =>
      makeStep({ id: `step-${i}`, type: "text", label: `Q${i}` }),
    );
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("rejects duplicate step IDs", () => {
    const steps = [
      makeStep({ id: "dupe-id", label: "Q1" }),
      makeStep({ id: "dupe-id", label: "Q2" }),
    ];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("rejects single step without options", () => {
    const steps = [{ id: "s1", type: "single" as const, label: "Q", options: [] }];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("rejects multi step without options", () => {
    const steps = [{ id: "s1", type: "multi" as const, label: "Q", options: [] }];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("rejects multi step where min > max", () => {
    const steps = [{
      id: "s1", type: "multi" as const, label: "Q",
      options: [{ id: "o1", label: "O" }, { id: "o2", label: "O2" }],
      min: 5, max: 2,
    }];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("rejects rating step where min > max", () => {
    const steps = [{ id: "s1", type: "rating" as const, label: "Q", min: 5, max: 1 }];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(false);
  });

  it("accepts text and datetime steps without options", () => {
    const steps = [
      { id: "t1", type: "text" as const, label: "Free text" },
      { id: "t2", type: "datetime" as const, label: "Pick time" },
    ];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(true);
  });

  it("rejects config JSON exceeding 64KB", () => {
    const bigMessage = "x".repeat(70_000);
    const r = inviteConfigSchema.safeParse(makeConfig({ openerMessage: bigMessage }));
    expect(r.success).toBe(false);
  });

  it("accepts single step with allowFreeText option and freeTextPlaceholder", () => {
    const steps = [{
      id: "s1",
      type: "single" as const,
      label: "Mau makan apa?",
      options: [
        { id: "sushi", label: "Sushi" },
        {
          id: "other",
          label: "Lainnya",
          allowFreeText: true,
          freeTextPlaceholder: "Tulis makanan favoritmu...",
        },
      ],
    }];
    expect(inviteConfigSchema.safeParse(makeConfig({ steps })).success).toBe(true);
  });

  it("rejects multi step that has an option with allowFreeText: true", () => {
    const steps = [{
      id: "m1",
      type: "multi" as const,
      label: "Pilih aktivitas",
      options: [
        { id: "movie", label: "Nonton" },
        { id: "other", label: "Lainnya", allowFreeText: true },
      ],
    }];
    const r = inviteConfigSchema.safeParse(makeConfig({ steps }));
    expect(r.success).toBe(false);
  });
});

// ── encodeSingleFreeTextAnswer & parseSingleAnswer ───────────────────────────

describe("encodeSingleFreeTextAnswer & parseSingleAnswer", () => {
  it("round-trips plain text", () => {
    const encoded = encodeSingleFreeTextAnswer("other", "Ramen");
    expect(encoded.startsWith(FREE_TEXT_ANSWER_PREFIX)).toBe(true);
    expect(parseSingleAnswer(encoded)).toEqual({
      optionId: "other",
      freeText: "Ramen",
      isFreeText: true,
    });
  });

  it("round-trips text containing colon ':'", () => {
    const text = "Jam 19:30: di cafe: lantai 2";
    const encoded = encodeSingleFreeTextAnswer("opt:1", text);
    expect(parseSingleAnswer(encoded)).toEqual({
      optionId: "opt:1",
      freeText: text,
      isFreeText: true,
    });
  });

  it("round-trips text containing newlines", () => {
    const text = "Baris pertama\nBaris kedua\r\nBaris ketiga";
    const encoded = encodeSingleFreeTextAnswer("other", text);
    expect(parseSingleAnswer(encoded)).toEqual({
      optionId: "other",
      freeText: text,
      isFreeText: true,
    });
  });

  it("round-trips text containing emoji", () => {
    const text = "🍜 Ramen pedas 🔥❤️";
    const encoded = encodeSingleFreeTextAnswer("other", text);
    expect(parseSingleAnswer(encoded)).toEqual({
      optionId: "other",
      freeText: text,
      isFreeText: true,
    });
  });

  it("round-trips empty string freeText", () => {
    const encoded = encodeSingleFreeTextAnswer("other", "");
    expect(parseSingleAnswer(encoded)).toEqual({
      optionId: "other",
      freeText: "",
      isFreeText: true,
    });
  });

  it("parses plain option id without prefix as non-freeText", () => {
    expect(parseSingleAnswer("mall")).toEqual({
      optionId: "mall",
      freeText: "",
      isFreeText: false,
    });
  });

  it("returns null for malformed prefix or invalid JSON payload", () => {
    expect(parseSingleAnswer(`${FREE_TEXT_ANSWER_PREFIX}not-json{`)).toBeNull();
    expect(parseSingleAnswer(`${FREE_TEXT_ANSWER_PREFIX}["only-one"]`)).toBeNull();
    expect(parseSingleAnswer(`${FREE_TEXT_ANSWER_PREFIX}["a","b","c"]`)).toBeNull();
    expect(parseSingleAnswer(`${FREE_TEXT_ANSWER_PREFIX}["a",123]`)).toBeNull();
    expect(parseSingleAnswer(`${FREE_TEXT_ANSWER_PREFIX}{"optionId":"a"}`)).toBeNull();
  });

  it("returns null for non-string inputs", () => {
    expect(parseSingleAnswer(null)).toBeNull();
    expect(parseSingleAnswer(undefined)).toBeNull();
    expect(parseSingleAnswer(123)).toBeNull();
    expect(parseSingleAnswer(["other", "Ramen"])).toBeNull();
    expect(parseSingleAnswer({ optionId: "other" })).toBeNull();
  });
});

// ── validateAnswersAgainstConfig ─────────────────────────────────────────────

describe("validateAnswersAgainstConfig", () => {
  const singleConfig: InviteConfig = makeConfig({
    steps: [{
      id: "pick",
      type: "single",
      label: "Pilih",
      required: true,
      options: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
    }],
  });

  it("passes valid single answer", () => {
    const r = validateAnswersAgainstConfig(singleConfig, { pick: "a" }, "");
    expect(r.valid).toBe(true);
  });

  it("fails missing required single answer", () => {
    const r = validateAnswersAgainstConfig(singleConfig, {}, "");
    expect(r.valid).toBe(false);
    expect(r.error).toBeTruthy();
  });

  it("fails invalid option id for single step", () => {
    const r = validateAnswersAgainstConfig(singleConfig, { pick: "unknown-option" }, "");
    expect(r.valid).toBe(false);
  });

  const singleFreeTextRequiredConfig: InviteConfig = makeConfig({
    steps: [{
      id: "food",
      type: "single",
      label: "Pilih makanan",
      required: true,
      options: [
        { id: "sushi", label: "Sushi" },
        { id: "other", label: "Lainnya", allowFreeText: true, freeTextPlaceholder: "Tulis..." },
      ],
    }],
  });

  const singleFreeTextOptionalConfig: InviteConfig = makeConfig({
    steps: [{
      id: "food",
      type: "single",
      label: "Pilih makanan",
      required: false,
      options: [
        { id: "sushi", label: "Sushi" },
        { id: "other", label: "Lainnya", allowFreeText: true },
      ],
    }],
  });

  it("passes when allowFreeText option is selected and text is filled", () => {
    const r = validateAnswersAgainstConfig(
      singleFreeTextRequiredConfig,
      { food: encodeSingleFreeTextAnswer("other", "Ramen") },
      "",
    );
    expect(r.valid).toBe(true);
  });

  it("fails when allowFreeText option is selected with empty or whitespace text (required: true)", () => {
    const emptyRes = validateAnswersAgainstConfig(
      singleFreeTextRequiredConfig,
      { food: encodeSingleFreeTextAnswer("other", "") },
      "",
    );
    expect(emptyRes.valid).toBe(false);

    const spaceRes = validateAnswersAgainstConfig(
      singleFreeTextRequiredConfig,
      { food: encodeSingleFreeTextAnswer("other", "   \n ") },
      "",
    );
    expect(spaceRes.valid).toBe(false);
  });

  it("fails when allowFreeText option is selected with empty or whitespace text (required: false)", () => {
    const emptyRes = validateAnswersAgainstConfig(
      singleFreeTextOptionalConfig,
      { food: encodeSingleFreeTextAnswer("other", "") },
      "",
    );
    expect(emptyRes.valid).toBe(false);

    const spaceRes = validateAnswersAgainstConfig(
      singleFreeTextOptionalConfig,
      { food: encodeSingleFreeTextAnswer("other", "   ") },
      "",
    );
    expect(spaceRes.valid).toBe(false);
  });

  it("fails when sending encoded free-text payload for a regular option (allowFreeText falsy)", () => {
    const r = validateAnswersAgainstConfig(
      singleFreeTextRequiredConfig,
      { food: encodeSingleFreeTextAnswer("sushi", "Salmon") },
      "",
    );
    expect(r.valid).toBe(false);
  });

  it("fails when sending plain opt.id for an option with allowFreeText: true", () => {
    const r = validateAnswersAgainstConfig(
      singleFreeTextRequiredConfig,
      { food: "other" },
      "",
    );
    expect(r.valid).toBe(false);
  });

  const multiConfig: InviteConfig = makeConfig({
    steps: [{
      id: "multi",
      type: "multi",
      label: "Pilih ganda",
      required: true,
      min: 1,
      max: 2,
      options: [
        { id: "x", label: "X" }, { id: "y", label: "Y" }, { id: "z", label: "Z" },
      ],
    }],
  });

  it("passes valid multi answer within min/max", () => {
    const r = validateAnswersAgainstConfig(multiConfig, { multi: ["x", "y"] }, "");
    expect(r.valid).toBe(true);
  });

  it("fails multi below min (0 selected, required min 1)", () => {
    const r = validateAnswersAgainstConfig(multiConfig, { multi: [] }, "");
    expect(r.valid).toBe(false);
  });

  it("fails multi above max (3 selected, max 2)", () => {
    const r = validateAnswersAgainstConfig(multiConfig, { multi: ["x", "y", "z"] }, "");
    expect(r.valid).toBe(false);
  });

  it("fails invalid option id in multi answer", () => {
    const r = validateAnswersAgainstConfig(multiConfig, { multi: ["x", "BAD"] }, "");
    expect(r.valid).toBe(false);
  });

  const textConfig: InviteConfig = makeConfig({
    steps: [{ id: "txt", type: "text", label: "Cerita", required: true }],
  });

  it("passes valid text answer", () => {
    const r = validateAnswersAgainstConfig(textConfig, { txt: "hello" }, "");
    expect(r.valid).toBe(true);
  });

  it("fails missing required text", () => {
    const r = validateAnswersAgainstConfig(textConfig, {}, "");
    expect(r.valid).toBe(false);
  });

  const datetimeConfig: InviteConfig = makeConfig({
    steps: [{ id: "dt", type: "datetime", label: "Kapan", required: false }],
  });

  it("passes valid datetime string", () => {
    const r = validateAnswersAgainstConfig(datetimeConfig, { dt: "2026-12-03T18:00" }, "");
    expect(r.valid).toBe(true);
  });

  it("passes empty optional datetime", () => {
    const r = validateAnswersAgainstConfig(datetimeConfig, {}, "");
    expect(r.valid).toBe(true);
  });

  it("fails datetime with array value (non-string)", () => {
    const r = validateAnswersAgainstConfig(datetimeConfig, { dt: ["2026-12-03"] as any }, "");
    expect(r.valid).toBe(false);
    expect(r.error).toContain("string");
  });

  it("fails datetime with number value (non-string)", () => {
    const r = validateAnswersAgainstConfig(datetimeConfig, { dt: 20261203 as any }, "");
    expect(r.valid).toBe(false);
    expect(r.error).toContain("string");
  });

  it("fails text with array value (non-string)", () => {
    const r = validateAnswersAgainstConfig(textConfig, { txt: ["hello"] as any }, "");
    expect(r.valid).toBe(false);
    expect(r.error).toContain("string");
  });

  it("fails text with number value (non-string)", () => {
    const r = validateAnswersAgainstConfig(textConfig, { txt: 42 as any }, "");
    expect(r.valid).toBe(false);
    expect(r.error).toContain("string");
  });

  const ratingConfig: InviteConfig = makeConfig({
    steps: [{ id: "rate", type: "rating", label: "Rating", required: true, min: 1, max: 5 }],
  });

  it("passes valid rating within range", () => {
    expect(validateAnswersAgainstConfig(ratingConfig, { rate: 3 }, "").valid).toBe(true);
  });

  it("fails rating below min", () => {
    expect(validateAnswersAgainstConfig(ratingConfig, { rate: 0 }, "").valid).toBe(false);
  });

  it("fails rating above max", () => {
    expect(validateAnswersAgainstConfig(ratingConfig, { rate: 6 }, "").valid).toBe(false);
  });

  it("fails missing required rating", () => {
    expect(validateAnswersAgainstConfig(ratingConfig, {}, "").valid).toBe(false);
  });

  const nameConfig: InviteConfig = makeConfig({ askRespondentName: true });

  it("fails askRespondentName when name is empty", () => {
    const r = validateAnswersAgainstConfig(nameConfig, { s1: "o1" }, "");
    expect(r.valid).toBe(false);
    expect(r.error).toContain("Nama");
  });

  it("passes askRespondentName when name is provided", () => {
    const r = validateAnswersAgainstConfig(nameConfig, { s1: "o1" }, "Nadia");
    expect(r.valid).toBe(true);
  });

  it("submitResponseSchema rejects answers_json > 32KB", () => {
    const bigAnswers: AnswersMap = { txt: "x".repeat(35_000) };
    const r = submitResponseSchema.safeParse({ answers: bigAnswers });
    expect(r.success).toBe(false);
  });

  it("submitResponseSchema accepts normal-sized answers", () => {
    const r = submitResponseSchema.safeParse({ answers: { s1: "o1" }, respondentName: "Test" });
    expect(r.success).toBe(true);
  });
});
