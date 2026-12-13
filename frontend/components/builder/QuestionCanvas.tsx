"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Plus, Search, Star, Trash2 } from "lucide-react";
import type { FormTheme, Question } from "@/types/form";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";
import { QUESTION_TYPE_MAP } from "@/lib/questionMeta";

interface QuestionCanvasProps {
  question: Question;
  index: number;
  totalQuestions: number;
  theme: FormTheme;
  onChange: (updated: Question) => void;
  onPrevQuestion: () => void;
  onNextQuestion: () => void;
  onOpenPreview: () => void;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function QuestionCanvas({
  question,
  index,
  totalQuestions,
  theme,
  onChange,
  onPrevQuestion,
  onNextQuestion,
  onOpenPreview,
}: QuestionCanvasProps) {
  const primaryColor = theme?.primary_color || "#6D4AFF";
  const backgroundColor = theme?.background_color || "#FFFFFF";
  const textColor = theme?.text_color || "#191919";
  const showNumbers = theme?.show_question_numbers ?? true;
  const settings = question.settings_json || {};
  const isLastQuestion = index >= totalQuestions - 1;

  const [previewAnswer, setPreviewAnswer] = useState("");
  const [previewSelectedChoices, setPreviewSelectedChoices] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState("");
  const [previewYesNo, setPreviewYesNo] = useState<"Yes" | "No" | null>(null);
  const [previewRating, setPreviewRating] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPreviewAnswer("");
    setPreviewSelectedChoices([]);
    setDropdownOpen(false);
    setDropdownSearch("");
    setPreviewYesNo(null);
    setPreviewRating(0);
  }, [question.id, question.type]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  const toggleChoiceSelection = (choiceId: string, forceSingle = false) => {
    const allowMultiple = !forceSingle && Boolean(settings.allow_multiple) && question.type === "multiple_choice";
    setPreviewSelectedChoices((prev) => {
      const exists = prev.includes(choiceId);
      if (allowMultiple) {
        return exists ? prev.filter((id) => id !== choiceId) : [...prev, choiceId];
      }
      return exists ? [] : [choiceId];
    });
  };

  const updateChoiceLabel = (choiceId: string, label: string) => {
    const nextChoices = (settings.choices || []).map((c) =>
      c.id === choiceId ? { ...c, label } : c
    );
    onChange({
      ...question,
      settings_json: { ...settings, choices: nextChoices },
    });
  };

  const addChoice = () => {
    const current = settings.choices || [];
    const nextChoices = [
      ...current,
      { id: crypto.randomUUID(), label: `Option ${current.length + 1}` },
    ];
    onChange({
      ...question,
      settings_json: { ...settings, choices: nextChoices },
    });
  };

  const removeChoice = (choiceId: string) => {
    const current = settings.choices || [];
    if (current.length <= 1) return;
    onChange({
      ...question,
      settings_json: {
        ...settings,
        choices: current.filter((c) => c.id !== choiceId),
      },
    });
  };

  return (
    <div
      className="flex min-h-[480px] w-full max-w-2xl flex-col justify-center rounded-2xl border border-border/90 p-8 shadow-elevated transition-colors sm:p-12"
      style={{ backgroundColor, color: textColor }}
    >
      {/* Question Number & Type Pill */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {showNumbers && (
            <span
              className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums"
              style={{ color: primaryColor }}
            >
              {index + 1}
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas/80 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
            <QuestionTypeIcon type={question.type} size="sm" />
            {QUESTION_TYPE_MAP[question.type]?.label}
          </span>
        </div>
      </div>

      {/* Inline Editable Question Title */}
      <div className="flex items-start gap-1">
        <input
          type="text"
          value={question.title}
          onChange={(e) => onChange({ ...question, title: e.target.value })}
          placeholder="Your question here..."
          className="w-full bg-transparent font-display text-2xl font-medium leading-snug tracking-tight outline-none placeholder:opacity-30 sm:text-3xl"
          style={{ color: textColor }}
        />
        {question.required && (
          <span className="mt-1 text-xl font-bold text-rose-500" title="Required">
            *
          </span>
        )}
      </div>

      {/* Inline Editable Description */}
      <input
        type="text"
        value={question.description || ""}
        onChange={(e) => onChange({ ...question, description: e.target.value })}
        placeholder="Description (optional)"
        className="mt-2.5 w-full bg-transparent text-base outline-none placeholder:opacity-35"
        style={{ color: textColor, opacity: question.description ? 0.72 : 0.55 }}
      />

      {/* Interactive Type Editor & Preview */}
      <div className="mt-8">
        {(question.type === "short_text" ||
          question.type === "email" ||
          question.type === "number") && (
          <div>
            <input
              type={
                question.type === "email"
                  ? "email"
                  : question.type === "number"
                  ? "number"
                  : "text"
              }
              value={previewAnswer}
              onChange={(e) => setPreviewAnswer(e.target.value)}
              placeholder={
                settings.placeholder ||
                (question.type === "email"
                  ? "name@example.com"
                  : question.type === "number"
                  ? "0"
                  : "Type your answer here...")
              }
              style={{ color: textColor }}
              className="w-full border-b-2 border-black/20 bg-transparent pb-2.5 text-lg outline-none transition-colors placeholder:text-black/35 focus:border-brand"
            />
            <p className="mt-1.5 text-[11px] opacity-45">
              Type to test answer input — customize placeholder in the right panel
            </p>
          </div>
        )}

        {question.type === "long_text" && (
          <div>
            <textarea
              rows={2}
              value={previewAnswer}
              onChange={(e) => setPreviewAnswer(e.target.value)}
              placeholder={
                settings.placeholder || "Type your detailed answer here..."
              }
              style={{ color: textColor }}
              className="w-full resize-none border-b-2 border-black/20 bg-transparent pb-2 text-base outline-none transition-colors placeholder:text-black/35 focus:border-brand"
            />
            <p className="mt-1.5 text-[11px] opacity-45">
              Type to test answer input — customize placeholder in the right panel
            </p>
          </div>
        )}

        {(question.type === "multiple_choice" || question.type === "dropdown") && (
          <div className="space-y-2">
            {question.type === "dropdown" && (() => {
              const allChoices = settings.choices || [];
              const selectedChoice = allChoices.find((c) =>
                previewSelectedChoices.includes(c.id)
              );
              const filtered = allChoices.filter((c) =>
                c.label.toLowerCase().includes(dropdownSearch.trim().toLowerCase())
              );
              return (
                <div className="relative mb-4 sm:max-w-md" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    style={{
                      borderColor:
                        dropdownOpen || selectedChoice
                          ? primaryColor
                          : "rgba(25,25,25,0.2)",
                      color: textColor,
                    }}
                    className="flex w-full items-center justify-between border-b-2 bg-transparent pb-2.5 text-left text-lg outline-none transition-colors"
                  >
                    <span className={selectedChoice ? "font-medium" : "opacity-45"}>
                      {selectedChoice ? selectedChoice.label : "Type or select an option"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 opacity-60 transition-transform ${
                        dropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-white shadow-elevated">
                      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                        <Search className="h-3.5 w-3.5 text-ink-subtle" />
                        <input
                          type="text"
                          autoFocus
                          value={dropdownSearch}
                          onChange={(e) => setDropdownSearch(e.target.value)}
                          placeholder="Search options..."
                          className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
                        />
                      </div>
                      <div className="max-h-48 overflow-y-auto p-1.5">
                        {filtered.length === 0 ? (
                          <p className="px-3 py-3 text-center text-xs text-ink-muted">
                            No matching options
                          </p>
                        ) : (
                          filtered.map((choice) => {
                            const selected = previewSelectedChoices.includes(choice.id);
                            return (
                              <button
                                key={choice.id}
                                type="button"
                                onClick={() => {
                                  setPreviewSelectedChoices([choice.id]);
                                  setDropdownOpen(false);
                                }}
                                style={{
                                  backgroundColor: selected
                                    ? `${primaryColor}14`
                                    : undefined,
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-canvas"
                              >
                                <span>{choice.label}</span>
                                {selected && (
                                  <Check
                                    className="h-3.5 w-3.5"
                                    style={{ color: primaryColor }}
                                  />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
            <div className="space-y-2 sm:max-w-md">
              {(settings.choices || []).map((choice, idx) => {
                const isSelected = previewSelectedChoices.includes(choice.id);
                return (
                  <div
                    key={choice.id}
                    onClick={() =>
                      toggleChoiceSelection(choice.id, question.type === "dropdown")
                    }
                    style={{
                      borderColor: isSelected ? primaryColor : "rgba(25,25,25,0.16)",
                      backgroundColor: isSelected
                        ? `${primaryColor}12`
                        : "rgba(255,255,255,0.85)",
                    }}
                    className="group flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 transition-all hover:border-black/35"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleChoiceSelection(choice.id, question.type === "dropdown");
                      }}
                      style={{
                        backgroundColor: isSelected ? primaryColor : "transparent",
                        borderColor: isSelected ? primaryColor : "rgba(25,25,25,0.22)",
                        color: isSelected ? "#FFFFFF" : textColor,
                      }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors"
                      aria-label={`Select ${choice.label}`}
                    >
                      {question.type === "multiple_choice"
                        ? LETTERS[idx] || idx + 1
                        : idx + 1}
                    </button>
                    <input
                      type="text"
                      value={choice.label}
                      onChange={(e) => updateChoiceLabel(choice.id, e.target.value)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isSelected) {
                          toggleChoiceSelection(choice.id, question.type === "dropdown");
                        }
                      }}
                      className="w-full bg-transparent text-sm font-medium text-ink outline-none"
                    />
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: primaryColor }}
                      />
                    )}
                    {(settings.choices || []).length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeChoice(choice.id);
                        }}
                        className="rounded p-1 text-ink-subtle opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                        aria-label="Remove choice"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-1 sm:max-w-md">
              <button
                type="button"
                onClick={addChoice}
                style={{ color: primaryColor }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add choice
              </button>
              <span className="text-[11px] opacity-45">
                Click badge to select · click text to rename
              </span>
            </div>
          </div>
        )}

        {question.type === "yes_no" && (
          <div>
            <div className="grid max-w-sm grid-cols-2 gap-3">
              {(
                [
                  { key: "Y", label: "Yes" },
                  { key: "N", label: "No" },
                ] as const
              ).map((item) => {
                const selected = previewYesNo === item.label;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setPreviewYesNo((prev) =>
                        prev === item.label ? null : item.label
                      )
                    }
                    style={{
                      borderColor: selected ? primaryColor : "rgba(25,25,25,0.16)",
                      backgroundColor: selected
                        ? `${primaryColor}14`
                        : "rgba(255,255,255,0.85)",
                    }}
                    className="flex items-center justify-between gap-2.5 rounded-xl border px-4 py-3 text-left transition-all hover:border-black/35"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        style={{
                          backgroundColor: selected ? primaryColor : "transparent",
                          borderColor: selected ? primaryColor : "rgba(25,25,25,0.25)",
                          color: selected ? "#FFFFFF" : textColor,
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded border text-xs font-bold transition-colors"
                      >
                        {item.key}
                      </span>
                      <span className="text-sm font-medium text-ink">
                        {item.label}
                      </span>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] opacity-45">
              Click Yes or No to preview selection
            </p>
          </div>
        )}

        {question.type === "rating" && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {Array.from(
                { length: settings.max_rating || 5 },
                (_, idx) => idx + 1
              ).map((score) => {
                const active = score <= previewRating;
                const exact = score === previewRating;
                return settings.rating_shape === "number" ? (
                  <button
                    key={score}
                    type="button"
                    onClick={() =>
                      setPreviewRating((prev) => (prev === score ? 0 : score))
                    }
                    style={{
                      borderColor: exact ? primaryColor : "rgba(25,25,25,0.16)",
                      backgroundColor: exact
                        ? primaryColor
                        : active
                        ? `${primaryColor}18`
                        : "rgba(255,255,255,0.85)",
                      color: exact ? "#FFFFFF" : textColor,
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-semibold transition-all hover:scale-105"
                  >
                    {score}
                  </button>
                ) : (
                  <button
                    key={score}
                    type="button"
                    onClick={() =>
                      setPreviewRating((prev) => (prev === score ? 0 : score))
                    }
                    aria-label={`Preview rating ${score}`}
                    className="flex flex-col items-center gap-1 rounded-lg px-1 py-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className="h-7 w-7 transition-colors"
                      style={{
                        color: active ? primaryColor : "rgba(25,25,25,0.25)",
                        fill: active ? primaryColor : "transparent",
                      }}
                    />
                    <span className="text-[11px] opacity-60">{score}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] opacity-45">
              Click to preview rating selection
            </p>
          </div>
        )}
      </div>

      {/* Functional Canvas Navigation */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {index > 0 && (
            <button
              type="button"
              onClick={onPrevQuestion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/90 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-canvas"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLastQuestion) {
                onOpenPreview();
              } else {
                onNextQuestion();
              }
            }}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
          >
            {isLastQuestion
              ? theme?.submit_text || "Preview submit"
              : theme?.button_text || "Continue"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="text-[11px] opacity-45">
          {index + 1} of {totalQuestions}
        </span>
      </div>
    </div>
  );
}
