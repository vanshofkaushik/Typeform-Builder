import type { AnswerValue, Question } from "@/types/form";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isAnswerEmpty(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function validateQuestionAnswer(
  question: Question,
  value: AnswerValue | undefined
): string | null {
  if (isAnswerEmpty(value)) {
    if (question.required) {
      return "Please fill this in before continuing.";
    }
    return null;
  }

  const settings = question.settings_json || {};

  switch (question.type) {
    case "short_text":
    case "long_text": {
      const strVal = String(value ?? "").trim();
      if (settings.max_length && strVal.length > settings.max_length) {
        return `Please keep your answer under ${settings.max_length} characters.`;
      }
      return null;
    }

    case "email": {
      const strVal = String(value ?? "").trim();
      if (!EMAIL_REGEX.test(strVal)) {
        return "Hmm... that email doesn't look quite right.";
      }
      return null;
    }

    case "number": {
      const numVal = Number(value);
      if (Number.isNaN(numVal) || !Number.isFinite(numVal)) {
        return "Please enter a valid number.";
      }
      if (
        settings.min_value !== undefined &&
        settings.min_value !== null &&
        numVal < settings.min_value
      ) {
        return `Value must be at least ${settings.min_value}.`;
      }
      if (
        settings.max_value !== undefined &&
        settings.max_value !== null &&
        numVal > settings.max_value
      ) {
        return `Value must be at most ${settings.max_value}.`;
      }
      return null;
    }

    case "yes_no": {
      const normalized = String(value ?? "").trim().toLowerCase();
      if (normalized !== "yes" && normalized !== "no") {
        return "Please select Yes or No.";
      }
      return null;
    }

    case "rating": {
      const numVal = Number(value);
      const maxRating = settings.max_rating || 5;
      if (!Number.isInteger(numVal) || numVal < 1 || numVal > maxRating) {
        return `Please select a rating between 1 and ${maxRating}.`;
      }
      return null;
    }

    case "multiple_choice":
    case "dropdown": {
      const choices = settings.choices || [];
      if (choices.length === 0) return null;
      const validSet = new Set(choices.flatMap((c) => [c.id, c.label]));
      if (Array.isArray(value)) {
        if (value.length === 0 && question.required) {
          return "Please select at least one option.";
        }
        const allValid = value.every((item) => validSet.has(item));
        if (!allValid) return "Please select a valid option.";
      } else {
        if (!validSet.has(String(value))) {
          return "Please select a valid option.";
        }
      }
      return null;
    }

    default:
      return null;
  }
}
