import { describe, it, expect } from "vitest";
import {
  encodeSingleFreeTextAnswer,
  isStepAnswered,
  getStepValidationError,
  formatAnswerDisplay,
} from "../src/web/themes/_utils";
import type { InviteStep } from "../src/shared/theme-contract";

const regularSingleStep: InviteStep = {
  id: "place",
  type: "single",
  label: "Pilih tempat",
  required: true,
  options: [
    { id: "mall", label: "Mall" },
    { id: "cafe", label: "Cafe", emoji: "☕" },
  ],
};

const freeTextSingleStep: InviteStep = {
  id: "food",
  type: "single",
  label: "Mau makan apa?",
  required: true,
  options: [
    { id: "sushi", label: "Sushi", emoji: "🍣" },
    {
      id: "other",
      label: "Lainnya",
      emoji: "✍️",
      allowFreeText: true,
      freeTextPlaceholder: "Tulis makanan favoritmu...",
    },
  ],
};

const optionalFreeTextSingleStep: InviteStep = {
  ...freeTextSingleStep,
  required: false,
};

describe("isStepAnswered", () => {
  it("returns false when single step is unanswered or empty string", () => {
    expect(isStepAnswered(regularSingleStep, {})).toBe(false);
    expect(isStepAnswered(regularSingleStep, { place: "" })).toBe(false);
    expect(isStepAnswered(regularSingleStep, { place: "   " })).toBe(false);
  });

  it("returns true for regular single option", () => {
    expect(isStepAnswered(regularSingleStep, { place: "mall" })).toBe(true);
  });

  it("returns false for allowFreeText option when text is empty or whitespace", () => {
    expect(
      isStepAnswered(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", ""),
      }),
    ).toBe(false);
    expect(
      isStepAnswered(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", "   \n  "),
      }),
    ).toBe(false);
  });

  it("returns false when plain option id is stored for allowFreeText option", () => {
    expect(isStepAnswered(freeTextSingleStep, { food: "other" })).toBe(false);
  });

  it("returns true for allowFreeText option when text is filled", () => {
    expect(
      isStepAnswered(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", "Ramen"),
      }),
    ).toBe(true);
  });

  it("returns false when optionId does not exist in step.options", () => {
    expect(isStepAnswered(regularSingleStep, { place: "beach" })).toBe(false);
    expect(
      isStepAnswered(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("deleted", "Ramen"),
      }),
    ).toBe(false);
  });
});

describe("getStepValidationError", () => {
  it("validates regular single step", () => {
    expect(getStepValidationError(regularSingleStep, {})).toContain("Pilih tempat");
    expect(getStepValidationError(regularSingleStep, { place: "cafe" })).toBeNull();
    expect(
      getStepValidationError({ ...regularSingleStep, required: false }, {}),
    ).toBeNull();
  });

  it("returns error when allowFreeText option has empty or whitespace text (required and optional)", () => {
    const emptyVal = encodeSingleFreeTextAnswer("other", "");
    const spaceVal = encodeSingleFreeTextAnswer("other", "   ");

    const reqErr = getStepValidationError(freeTextSingleStep, { food: emptyVal });
    expect(reqErr).toContain("Lainnya");
    expect(reqErr).toContain("Mau makan apa?");

    expect(
      getStepValidationError(freeTextSingleStep, { food: spaceVal }),
    ).toContain("Lainnya");

    expect(
      getStepValidationError(optionalFreeTextSingleStep, { food: emptyVal }),
    ).toContain("Lainnya");
  });

  it("returns error when plain option id is provided for allowFreeText option", () => {
    expect(getStepValidationError(freeTextSingleStep, { food: "other" })).toContain(
      "Lainnya",
    );
  });

  it("returns null when allowFreeText option has non-empty text", () => {
    expect(
      getStepValidationError(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", "Ramen"),
      }),
    ).toBeNull();
  });

  it("returns error when encoded free-text payload is used on non-freeText option", () => {
    const err = getStepValidationError(freeTextSingleStep, {
      food: encodeSingleFreeTextAnswer("sushi", "Salmon"),
    });
    expect(err).toContain("tidak valid");
  });

  it("returns error when optionId does not exist in step.options", () => {
    const plainErr = getStepValidationError(regularSingleStep, { place: "beach" });
    expect(plainErr).toContain("tidak valid");

    const optionalErr = getStepValidationError(
      { ...regularSingleStep, required: false },
      { place: "beach" },
    );
    expect(optionalErr).toContain("tidak valid");

    const freeTextErr = getStepValidationError(freeTextSingleStep, {
      food: encodeSingleFreeTextAnswer("deleted", "Ramen"),
    });
    expect(freeTextErr).toContain("tidak valid");
  });
});

describe("formatAnswerDisplay", () => {
  it("returns 'Belum dijawab' when unanswered", () => {
    expect(formatAnswerDisplay(regularSingleStep, {})).toBe("Belum dijawab");
    expect(formatAnswerDisplay(regularSingleStep, { place: "" })).toBe("Belum dijawab");
  });

  it("formats regular single options with and without emoji", () => {
    expect(formatAnswerDisplay(regularSingleStep, { place: "mall" })).toBe("Mall");
    expect(formatAnswerDisplay(regularSingleStep, { place: "cafe" })).toBe("☕ Cafe");
  });

  it("formats free-text single option with option emoji, label, and trimmed text", () => {
    expect(
      formatAnswerDisplay(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", "Ramen"),
      }),
    ).toBe("✍️ Lainnya: Ramen");

    expect(
      formatAnswerDisplay(freeTextSingleStep, {
        food: encodeSingleFreeTextAnswer("other", "  Ramen  "),
      }),
    ).toBe("✍️ Lainnya: Ramen");
  });

  it("falls back safely to free-text when option was deleted from step.options", () => {
    const stepWithoutOther: InviteStep = {
      ...freeTextSingleStep,
      options: [{ id: "sushi", label: "Sushi", emoji: "🍣" }],
    };

    const display = formatAnswerDisplay(stepWithoutOther, {
      food: encodeSingleFreeTextAnswer("other", "Ramen"),
    });
    expect(display).toBe("Ramen");
    expect(display).not.toContain("other");
    expect(display).not.toContain("__datein_freetext__");
  });

  it("falls back to 'Lainnya' when option was deleted and free-text is empty", () => {
    const stepWithoutOther: InviteStep = {
      ...freeTextSingleStep,
      options: [{ id: "sushi", label: "Sushi", emoji: "🍣" }],
    };

    expect(
      formatAnswerDisplay(stepWithoutOther, {
        food: encodeSingleFreeTextAnswer("other", "   "),
      }),
    ).toBe("Lainnya");
  });
});
