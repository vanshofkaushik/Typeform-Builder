"use client";

import React, { useRef, useState } from "react";
import { Check, Copy, Palette, Plus, Sliders, Trash2 } from "lucide-react";
import type { FormTheme, Question, QuestionSettings, QuestionType } from "@/types/form";
import {
  QUESTION_TYPE_DEFINITIONS,
  QUESTION_TYPE_MAP,
} from "@/lib/questionMeta";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";

interface QuestionSettingsPanelProps {
  question: Question | null;
  theme: FormTheme;
  onUpdateQuestion: (updated: Question) => void;
  onDuplicateQuestion: (question: Question) => void;
  onDeleteQuestion: (question: Question) => void;
  onUpdateTheme: (updated: FormTheme) => void;
}

const ACCENT_SWATCHES = ["#6D4AFF", "#191919", "#0D9488", "#2563EB", "#DB2777", "#D97706"];
const BG_SWATCHES = [
  { label: "Pure White", color: "#FFFFFF" },
  { label: "Warm Paper", color: "#FAF8F5" },
  { label: "Soft Violet", color: "#F7F5FF" },
  { label: "Cool Mist", color: "#F5F8FA" },
];

export function QuestionSettingsPanel({
  question,
  theme,
  onUpdateQuestion,
  onDuplicateQuestion,
  onDeleteQuestion,
  onUpdateTheme,
}: QuestionSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<"question" | "design">("question");
  const typeDraftsRef = useRef<
    Record<
      string,
      Partial<
        Record<
          QuestionType,
          { title: string; description: string; settings_json: QuestionSettings }
        >
      >
    >
  >({});

  const handleTypeChange = (newType: QuestionType) => {
    if (!question || newType === question.type) return;
    const def = QUESTION_TYPE_MAP[newType];
    const currentSettings = question.settings_json || {};

    // Remember this question's text & settings under its current type
    if (!typeDraftsRef.current[question.id]) {
      typeDraftsRef.current[question.id] = {};
    }
    typeDraftsRef.current[question.id][question.type] = {
      title: question.title,
      description: question.description || "",
      settings_json: structuredClone(currentSettings),
    };

    const cached = typeDraftsRef.current[question.id][newType];
    if (cached) {
      onUpdateQuestion({
        ...question,
        type: newType,
        title: cached.title,
        description: cached.description,
        settings_json: structuredClone(cached.settings_json),
      });
      return;
    }

    const nextSettings = def.defaultSettings();

    // Preserve choices when switching between multiple_choice and dropdown
    if (
      (newType === "multiple_choice" || newType === "dropdown") &&
      (question.type === "multiple_choice" || question.type === "dropdown") &&
      currentSettings.choices?.length
    ) {
      nextSettings.choices = currentSettings.choices;
    }

    onUpdateQuestion({
      ...question,
      type: newType,
      title: def.defaultTitle,
      description: def.defaultDescription,
      settings_json: nextSettings,
    });
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-border p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("question")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
            activeTab === "question"
              ? "bg-canvas text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          Question
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("design")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
            activeTab === "design"
              ? "bg-canvas text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          Design
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === "question" ? (
          question ? (
            <div className="space-y-6">
              {/* Question Type Selector */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Type
                </label>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {QUESTION_TYPE_DEFINITIONS.map((def) => {
                    const active = question.type === def.type;
                    return (
                      <button
                        key={def.type}
                        type="button"
                        onClick={() => handleTypeChange(def.type)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-left text-[11px] font-medium transition-colors ${
                          active
                            ? "border-brand bg-brand-soft/60 text-brand"
                            : "border-border bg-white text-ink hover:bg-canvas"
                        }`}
                      >
                        <QuestionTypeIcon type={def.type} size="sm" />
                        <span className="truncate">{def.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-ink-subtle">
                  Changes the type of the selected question. Use <strong>+ Add</strong> on the left to add another question.
                </p>
              </div>

              {/* Title & Description */}
              <div className="space-y-3 border-t border-border pt-5">
                <div>
                  <label className="block text-xs font-medium text-ink">Question label</label>
                  <input
                    type="text"
                    value={question.title}
                    onChange={(e) =>
                      onUpdateQuestion({ ...question, title: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
                    Description / Help text
                  </label>
                  <textarea
                    rows={2}
                    value={question.description || ""}
                    onChange={(e) =>
                      onUpdateQuestion({ ...question, description: e.target.value })
                    }
                    placeholder="Optional guidance for respondents"
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>
              </div>

              {/* Required Toggle */}
              <div className="flex items-center justify-between border-t border-border pt-5">
                <div>
                  <p className="text-xs font-semibold text-ink">Required</p>
                  <p className="text-[11px] text-ink-muted">
                    Respondents cannot skip this question
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={question.required}
                  onClick={() =>
                    onUpdateQuestion({ ...question, required: !question.required })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    question.required ? "bg-brand" : "bg-stone-200"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      question.required ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Type-Specific Settings */}
              {(question.type === "multiple_choice" || question.type === "dropdown") && (
                <div className="space-y-3 border-t border-border pt-5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-ink">Answer choices</label>
                    <button
                      type="button"
                      onClick={() => {
                        const current = question.settings_json?.choices || [];
                        onUpdateQuestion({
                          ...question,
                          settings_json: {
                            ...question.settings_json,
                            choices: [
                              ...current,
                              {
                                id: crypto.randomUUID(),
                                label: `Option ${current.length + 1}`,
                              },
                            ],
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(question.settings_json?.choices || []).map((choice, idx) => (
                      <div key={choice.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={choice.label}
                          onChange={(e) => {
                            const next = (question.settings_json?.choices || []).map((c) =>
                              c.id === choice.id ? { ...c, label: e.target.value } : c
                            );
                            onUpdateQuestion({
                              ...question,
                              settings_json: {
                                ...question.settings_json,
                                choices: next,
                              },
                            });
                          }}
                          placeholder={`Option ${idx + 1}`}
                          className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                        {(question.settings_json?.choices || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = (question.settings_json?.choices || []).filter(
                                (c) => c.id !== choice.id
                              );
                              onUpdateQuestion({
                                ...question,
                                settings_json: {
                                  ...question.settings_json,
                                  choices: next,
                                },
                              });
                            }}
                            className="rounded-lg p-1.5 text-ink-subtle hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Delete choice"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {question.type === "multiple_choice" && (
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs font-medium text-ink">
                        Allow multiple selections
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(question.settings_json?.allow_multiple)}
                        onClick={() =>
                          onUpdateQuestion({
                            ...question,
                            settings_json: {
                              ...question.settings_json,
                              allow_multiple: !question.settings_json?.allow_multiple,
                            },
                          })
                        }
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          question.settings_json?.allow_multiple
                            ? "bg-brand"
                            : "bg-stone-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            question.settings_json?.allow_multiple
                              ? "translate-x-4"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {question.type === "rating" && (
                <div className="space-y-4 border-t border-border pt-5">
                  <div>
                    <label className="block text-xs font-semibold text-ink">
                      Scale length
                    </label>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {[5, 7, 10].map((steps) => (
                        <button
                          key={steps}
                          type="button"
                          onClick={() =>
                            onUpdateQuestion({
                              ...question,
                              settings_json: {
                                ...question.settings_json,
                                max_rating: steps,
                              },
                            })
                          }
                          className={`rounded-lg border py-1.5 text-xs font-semibold ${
                            (question.settings_json?.max_rating || 5) === steps
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-border bg-white text-ink hover:bg-canvas"
                          }`}
                        >
                          1 – {steps}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">
                      Rating style
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(["star", "number"] as const).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() =>
                            onUpdateQuestion({
                              ...question,
                              settings_json: {
                                ...question.settings_json,
                                rating_shape: shape,
                              },
                            })
                          }
                          className={`rounded-lg border py-1.5 text-xs font-semibold capitalize ${
                            (question.settings_json?.rating_shape || "star") === shape
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-border bg-white text-ink hover:bg-canvas"
                          }`}
                        >
                          {shape}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {question.type === "number" && (
                <div className="space-y-3 border-t border-border pt-5">
                  <p className="text-xs font-semibold text-ink">Numeric bounds</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-ink-muted">Min value</label>
                      <input
                        type="number"
                        value={question.settings_json?.min_value ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion({
                            ...question,
                            settings_json: {
                              ...question.settings_json,
                              min_value:
                                e.target.value === "" ? null : Number(e.target.value),
                            },
                          })
                        }
                        placeholder="None"
                        className="mt-1 w-full rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-ink-muted">Max value</label>
                      <input
                        type="number"
                        value={question.settings_json?.max_value ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion({
                            ...question,
                            settings_json: {
                              ...question.settings_json,
                              max_value:
                                e.target.value === "" ? null : Number(e.target.value),
                            },
                          })
                        }
                        placeholder="None"
                        className="mt-1 w-full rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(question.type === "short_text" ||
                question.type === "long_text" ||
                question.type === "email") && (
                <div className="space-y-3 border-t border-border pt-5">
                  <div>
                    <label className="block text-xs font-medium text-ink">
                      Placeholder text
                    </label>
                    <input
                      type="text"
                      value={question.settings_json?.placeholder || ""}
                      onChange={(e) =>
                        onUpdateQuestion({
                          ...question,
                          settings_json: {
                            ...question.settings_json,
                            placeholder: e.target.value,
                          },
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  {question.type !== "email" && (
                    <div>
                      <label className="block text-xs font-medium text-ink">
                        Max character limit
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={question.settings_json?.max_length ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion({
                            ...question,
                            settings_json: {
                              ...question.settings_json,
                              max_length:
                                e.target.value === "" ? null : Number(e.target.value),
                            },
                          })
                        }
                        placeholder="Unlimited"
                        className="mt-1.5 w-full rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex items-center gap-2 border-t border-border pt-5">
                <button
                  type="button"
                  onClick={() => onDuplicateQuestion(question)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-ink hover:bg-canvas"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteQuestion(question)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              Select a question from the left sidebar to configure its settings.
            </p>
          )
        ) : (
          /* Design & Thank You Screen Tab */
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-ink">Accent color</label>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {ACCENT_SWATCHES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => onUpdateTheme({ ...theme, primary_color: color })}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                      theme.primary_color === color ? "border-ink" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Accent ${color}`}
                  >
                    {theme.primary_color === color && (
                      <Check className="h-3.5 w-3.5 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <label className="block text-xs font-semibold text-ink">Background</label>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {BG_SWATCHES.map((bg) => (
                  <button
                    key={bg.color}
                    type="button"
                    onClick={() =>
                      onUpdateTheme({ ...theme, background_color: bg.color })
                    }
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium ${
                      theme.background_color === bg.color
                        ? "border-brand ring-1 ring-brand"
                        : "border-border"
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-border"
                      style={{ backgroundColor: bg.color }}
                    />
                    <span className="truncate text-ink">{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-5">
              <div>
                <label className="block text-xs font-medium text-ink">
                  Continue button label
                </label>
                <input
                  type="text"
                  value={theme.button_text || "Continue"}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, button_text: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-border px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink">
                  Submit button label
                </label>
                <input
                  type="text"
                  value={theme.submit_text || "Submit"}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, submit_text: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-border px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-5">
              <p className="text-xs font-semibold text-ink">Thank-You Screen</p>
              <div>
                <label className="block text-[11px] text-ink-muted">Headline</label>
                <input
                  type="text"
                  value={theme.thank_you_title || ""}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, thank_you_title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-ink-muted">Subtext</label>
                <textarea
                  rows={3}
                  value={theme.thank_you_description || ""}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, thank_you_description: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink">Show progress bar</span>
                <input
                  type="checkbox"
                  checked={theme.show_progress_bar ?? true}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, show_progress_bar: e.target.checked })
                  }
                  className="h-4 w-4 accent-brand"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink">
                  Show question numbers
                </span>
                <input
                  type="checkbox"
                  checked={theme.show_question_numbers ?? true}
                  onChange={(e) =>
                    onUpdateTheme({ ...theme, show_question_numbers: e.target.checked })
                  }
                  className="h-4 w-4 accent-brand"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
