import type { Question, QuestionSettings, QuestionType } from "@/types/form";

export interface QuestionTypeDefinition {
  type: QuestionType;
  label: string;
  description: string;
  badgeColor: string;
  badgeBg: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultSettings: () => QuestionSettings;
}

export const QUESTION_TYPE_DEFINITIONS: QuestionTypeDefinition[] = [
  {
    type: "short_text",
    label: "Short text",
    description: "Names, titles, or brief single-line answers",
    badgeColor: "#4F46E5",
    badgeBg: "#EEF2FF",
    defaultTitle: "What is your name?",
    defaultDescription: "Let us know who we are speaking with.",
    defaultSettings: () => ({ placeholder: "Type your answer here..." }),
  },
  {
    type: "long_text",
    label: "Long text",
    description: "Detailed feedback, stories, or explanations",
    badgeColor: "#6D4AFF",
    badgeBg: "#F3EFFF",
    defaultTitle: "Share your thoughts in detail",
    defaultDescription: "Feel free to include any context or examples.",
    defaultSettings: () => ({ placeholder: "Type your detailed response here..." }),
  },
  {
    type: "multiple_choice",
    label: "Multiple choice",
    description: "Let respondents pick from distinct choices",
    badgeColor: "#0D9488",
    badgeBg: "#F0FDFA",
    defaultTitle: "Which option best fits your needs?",
    defaultDescription: "Choose one of the options below.",
    defaultSettings: () => ({
      choices: [
        { id: crypto.randomUUID(), label: "Option A" },
        { id: crypto.randomUUID(), label: "Option B" },
        { id: crypto.randomUUID(), label: "Option C" },
      ],
      allow_multiple: false,
    }),
  },
  {
    type: "dropdown",
    label: "Dropdown",
    description: "Compact searchable list of options",
    badgeColor: "#2563EB",
    badgeBg: "#EFF6FF",
    defaultTitle: "Select an option from the list",
    defaultDescription: "Choose the item that applies best.",
    defaultSettings: () => ({
      choices: [
        { id: crypto.randomUUID(), label: "Choice 1" },
        { id: crypto.randomUUID(), label: "Choice 2" },
        { id: crypto.randomUUID(), label: "Choice 3" },
      ],
    }),
  },
  {
    type: "email",
    label: "Email",
    description: "Collect and validate email addresses",
    badgeColor: "#DB2777",
    badgeBg: "#FDF2F8",
    defaultTitle: "What is your email address?",
    defaultDescription: "We'll only use this to follow up with you.",
    defaultSettings: () => ({ placeholder: "name@example.com" }),
  },
  {
    type: "number",
    label: "Number",
    description: "Quantities, years, budgets, or numeric values",
    badgeColor: "#D97706",
    badgeBg: "#FFFBEB",
    defaultTitle: "Enter a number",
    defaultDescription: "Provide a numeric value within the allowed range.",
    defaultSettings: () => ({ placeholder: "0", min_value: null, max_value: null }),
  },
  {
    type: "yes_no",
    label: "Yes / No",
    description: "Quick binary decision with Y/N keyboard shortcuts",
    badgeColor: "#059669",
    badgeBg: "#ECFDF5",
    defaultTitle: "Would you recommend us to a friend?",
    defaultDescription: "Select Yes or No to continue.",
    defaultSettings: () => ({}),
  },
  {
    type: "rating",
    label: "Rating",
    description: "Interactive star or numeric scale rating",
    badgeColor: "#7C3AED",
    badgeBg: "#F5F3FF",
    defaultTitle: "How would you rate your experience?",
    defaultDescription: "Choose a rating on the scale below.",
    defaultSettings: () => ({ max_rating: 5, rating_shape: "star" }),
  },
];

const KNOWN_DEFAULT_TITLES = new Set<string>([
  "",
  "Untitled question",
  "Your short answer question",
  "Choose one of the options below",
  "Would you like to continue?",
  ...QUESTION_TYPE_DEFINITIONS.map((d) => d.defaultTitle),
]);

const KNOWN_DEFAULT_DESCRIPTIONS = new Set<string>([
  "",
  "Let us know who we are speaking with.",
  ...QUESTION_TYPE_DEFINITIONS.map((d) => d.defaultDescription),
]);

export function isDefaultQuestionTitle(title: string): boolean {
  return KNOWN_DEFAULT_TITLES.has(title.trim());
}

export function isDefaultQuestionDescription(description?: string | null): boolean {
  return KNOWN_DEFAULT_DESCRIPTIONS.has((description ?? "").trim());
}

export const QUESTION_TYPE_MAP: Record<QuestionType, QuestionTypeDefinition> =
  QUESTION_TYPE_DEFINITIONS.reduce(
    (acc, def) => {
      acc[def.type] = def;
      return acc;
    },
    {} as Record<QuestionType, QuestionTypeDefinition>
  );

export function createQuestionTemplate(type: QuestionType, position: number): Question {
  const def = QUESTION_TYPE_MAP[type];
  return {
    id: crypto.randomUUID(),
    type,
    title: def.defaultTitle,
    description: def.defaultDescription,
    required: false,
    position,
    settings_json: def.defaultSettings(),
  };
}
