export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating";

export type FormStatus = "draft" | "published";

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface QuestionSettings {
  placeholder?: string;
  choices?: ChoiceOption[];
  allow_multiple?: boolean;
  max_rating?: number;
  rating_shape?: "star" | "number";
  min_value?: number | null;
  max_value?: number | null;
  max_length?: number | null;
}

export interface FormTheme {
  primary_color: string;
  background_color: string;
  text_color: string;
  button_text: string;
  submit_text: string;
  thank_you_title: string;
  thank_you_description: string;
  show_progress_bar: boolean;
  show_question_numbers: boolean;
}

export interface Question {
  id: string;
  form_id?: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  position: number;
  settings_json: QuestionSettings;
  created_at?: string;
  updated_at?: string;
}

export interface FormSummary {
  id: string;
  title: string;
  description: string;
  slug: string;
  status: FormStatus;
  theme_json: FormTheme;
  question_count: number;
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface FormListResponse {
  items: FormSummary[];
  total: number;
}

export interface FormDetail {
  id: string;
  title: string;
  description: string;
  slug: string;
  status: FormStatus;
  theme_json: FormTheme;
  questions: Question[];
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface PublicForm {
  id: string;
  title: string;
  description: string;
  slug: string;
  status: FormStatus;
  theme_json: FormTheme;
  questions: Question[];
}

export interface FormCreatePayload {
  title: string;
  description?: string;
  theme_json?: Partial<FormTheme>;
  questions?: Array<{
    id?: string;
    type: QuestionType;
    title: string;
    description?: string;
    required: boolean;
    position: number;
    settings_json: QuestionSettings;
  }>;
}

export interface FormUpdatePayload {
  title?: string;
  description?: string;
  slug?: string;
  theme_json?: Partial<FormTheme>;
  questions?: Array<{
    id?: string;
    type: QuestionType;
    title: string;
    description?: string;
    required: boolean;
    position: number;
    settings_json: QuestionSettings;
  }>;
}

export type AnswerValue = string | number | string[] | null;

export interface AnswerInputPayload {
  question_id: string;
  value: AnswerValue;
}

export interface SubmitResponsePayload {
  answers: AnswerInputPayload[];
  submission_id?: string;
}

export interface SubmitResponseResult {
  id: string;
  form_id: string;
  submitted_at: string;
  completion_status: string;
  message: string;
}

export interface AnswerRecord {
  id: string;
  question_id: string;
  question_title?: string | null;
  question_type?: QuestionType | null;
  answer_text?: string | null;
  answer_json?: {
    value?: unknown;
    selected?: string[];
    max_rating?: number;
  } | null;
}

export interface ResponseRecord {
  id: string;
  form_id: string;
  submitted_at: string;
  completion_status: string;
  answers: AnswerRecord[];
}

export interface ResponseListResult {
  form_id: string;
  form_title: string;
  total: number;
  questions: Question[];
  items: ResponseRecord[];
}

export interface ResponseDetailResult {
  id: string;
  form_id: string;
  form_title: string;
  submitted_at: string;
  completion_status: string;
  answers: AnswerRecord[];
}

export interface OptionBreakdown {
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionStat {
  question_id: string;
  title: string;
  type: QuestionType;
  position: number;
  total_answers: number;
  average?: number | null;
  min_value?: number | null;
  max_value?: number | null;
  distribution: OptionBreakdown[];
  recent_answers: string[];
}

export interface FormStatsResult {
  form_id: string;
  form_title: string;
  status: FormStatus;
  total_responses: number;
  completed_responses: number;
  last_submitted_at?: string | null;
  question_stats: QuestionStat[];
}
