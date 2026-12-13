"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search, Star } from "lucide-react";
import type { AnswerValue, Question } from "@/types/form";

interface QuestionInputProps {
  question: Question;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
  onSubmitStep: (overrideValue?: AnswerValue) => void;
  primaryColor: string;
  textColor: string;
  autoFocus?: boolean;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function QuestionInput({
  question,
  value,
  onChange,
  onSubmitStep,
  primaryColor,
  textColor,
  autoFocus = true,
}: QuestionInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState("");
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);

  const settings = useMemo(
    () => question.settings_json || {},
    [question.settings_json]
  );

  const scheduleAutoAdvance = useCallback(
    (nextVal: AnswerValue, delayMs = 200) => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        onSubmitStep(nextVal);
      }, delayMs);
    },
    [onSubmitStep]
  );

  useEffect(() => {
    setDropdownOpen(false);
    setDropdownSearch("");
    setHoveredRating(null);
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (!autoFocus) return;
    const timer = window.setTimeout(() => {
      if (
        question.type === "short_text" ||
        question.type === "email" ||
        question.type === "number"
      ) {
        inputRef.current?.focus();
      } else if (question.type === "long_text") {
        textareaRef.current?.focus();
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [question.id, question.type, autoFocus]);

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

  // Keyboard shortcuts for choice, yes/no, and rating questions
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (question.type === "multiple_choice") {
        const choices = settings.choices || [];
        const keyUpper = e.key.toUpperCase();
        const idx = LETTERS.indexOf(keyUpper);
        if (idx >= 0 && idx < choices.length) {
          e.preventDefault();
          const chosen = choices[idx];
          if (settings.allow_multiple) {
            const currentArr = Array.isArray(value) ? value : [];
            const exists = currentArr.includes(chosen.label);
            const nextArr = exists
              ? currentArr.filter((item) => item !== chosen.label)
              : [...currentArr, chosen.label];
            onChange(nextArr);
          } else {
            onChange(chosen.label);
            scheduleAutoAdvance(chosen.label, 200);
          }
        }
      } else if (question.type === "yes_no") {
        const keyLower = e.key.toLowerCase();
        if (keyLower === "y") {
          e.preventDefault();
          onChange("Yes");
          scheduleAutoAdvance("Yes", 200);
        } else if (keyLower === "n") {
          e.preventDefault();
          onChange("No");
          scheduleAutoAdvance("No", 200);
        }
      } else if (question.type === "rating") {
        const maxRating = settings.max_rating || 5;
        const digit = e.key === "0" && maxRating === 10 ? 10 : Number(e.key);
        if (Number.isInteger(digit) && digit >= 1 && digit <= maxRating) {
          e.preventDefault();
          onChange(digit);
          scheduleAutoAdvance(digit, 220);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [question.type, settings, value, onChange, scheduleAutoAdvance]);

  if (question.type === "short_text" || question.type === "email") {
    return (
      <input
        ref={inputRef}
        type={question.type === "email" ? "email" : "text"}
        inputMode={question.type === "email" ? "email" : "text"}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmitStep();
          }
        }}
        placeholder={
          settings.placeholder ||
          (question.type === "email" ? "name@example.com" : "Type your answer here...")
        }
        style={{
          color: textColor,
          borderColor: value ? primaryColor : "rgba(25,25,25,0.22)",
        }}
        className="w-full border-b-2 bg-transparent pb-3 text-xl font-normal outline-none transition-colors placeholder:text-black/30 focus:border-current sm:text-2xl"
      />
    );
  }

  if (question.type === "number") {
    return (
      <div>
        <input
          ref={inputRef}
          type="number"
          step="any"
          min={settings.min_value ?? undefined}
          max={settings.max_value ?? undefined}
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmitStep();
            }
          }}
          placeholder={settings.placeholder || "Type a number..."}
          style={{
            color: textColor,
            borderColor:
              value !== null && value !== "" ? primaryColor : "rgba(25,25,25,0.22)",
          }}
          className="w-full border-b-2 bg-transparent pb-3 text-xl font-normal outline-none transition-colors placeholder:text-black/30 sm:text-2xl"
        />
        {(settings.min_value !== null && settings.min_value !== undefined) ||
        (settings.max_value !== null && settings.max_value !== undefined) ? (
          <p className="mt-2 text-xs text-ink-muted">
            {settings.min_value !== null && settings.min_value !== undefined
              ? `Min: ${settings.min_value}`
              : ""}
            {settings.min_value !== null &&
            settings.min_value !== undefined &&
            settings.max_value !== null &&
            settings.max_value !== undefined
              ? " · "
              : ""}
            {settings.max_value !== null && settings.max_value !== undefined
              ? `Max: ${settings.max_value}`
              : ""}
          </p>
        ) : null}
      </div>
    );
  }

  if (question.type === "long_text") {
    return (
      <div>
        <textarea
          ref={textareaRef}
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmitStep();
            }
          }}
          placeholder={settings.placeholder || "Type your answer here..."}
          style={{
            color: textColor,
            borderColor: value ? primaryColor : "rgba(25,25,25,0.22)",
          }}
          className="w-full resize-none border-b-2 bg-transparent pb-3 text-lg font-normal leading-relaxed outline-none transition-colors placeholder:text-black/30 sm:text-xl"
        />
        <p className="mt-2 text-xs text-ink-subtle">
          <kbd className="rounded border border-border bg-canvas px-1.5 py-0.5 font-sans text-[11px] text-ink-muted">
            Shift
          </kbd>{" "}
          +{" "}
          <kbd className="rounded border border-border bg-canvas px-1.5 py-0.5 font-sans text-[11px] text-ink-muted">
            Enter
          </kbd>{" "}
          to add a new line
        </p>
      </div>
    );
  }

  if (question.type === "multiple_choice") {
    const choices = settings.choices || [];
    const allowMultiple = Boolean(settings.allow_multiple);
    const selectedSet = new Set(
      Array.isArray(value) ? value : typeof value === "string" && value ? [value] : []
    );

    return (
      <div className="space-y-2.5">
        {allowMultiple && (
          <p className="mb-2 text-xs font-medium text-ink-muted">
            Choose as many as you like
          </p>
        )}
        <div className="grid gap-2.5 sm:max-w-lg">
          {choices.map((choice, idx) => {
            const selected = selectedSet.has(choice.label) || selectedSet.has(choice.id);
            const letter = LETTERS[idx] || String(idx + 1);
            return (
              <motion.button
                key={choice.id}
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  if (allowMultiple) {
                    const current = Array.isArray(value) ? value : [];
                    const next = selected
                      ? current.filter((item) => item !== choice.label)
                      : [...current, choice.label];
                    onChange(next);
                  } else {
                    onChange(choice.label);
                    scheduleAutoAdvance(choice.label, 200);
                  }
                }}
                style={{
                  borderColor: selected ? primaryColor : "rgba(25,25,25,0.16)",
                  backgroundColor: selected ? `${primaryColor}12` : "rgba(255,255,255,0.85)",
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all hover:border-black/35"
              >
                <div className="flex items-center gap-3">
                  <span
                    style={{
                      backgroundColor: selected ? primaryColor : "transparent",
                      borderColor: selected ? primaryColor : "rgba(25,25,25,0.22)",
                      color: selected ? "#FFFFFF" : textColor,
                    }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors"
                  >
                    {letter}
                  </span>
                  <span className="text-base font-medium" style={{ color: textColor }}>
                    {choice.label}
                  </span>
                </div>
                {selected && (
                  <Check className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                )}
              </motion.button>
            );
          })}
        </div>
        {choices.length > 0 && (
          <p className="hidden text-[11px] opacity-45 sm:block">
            Tip: Press key{" "}
            <strong className="font-semibold">
              A{choices.length > 1 ? `–${LETTERS[Math.min(choices.length - 1, 25)]}` : ""}
            </strong>{" "}
            to select
          </p>
        )}
      </div>
    );
  }

  if (question.type === "dropdown") {
    const choices = settings.choices || [];
    const filteredChoices = choices.filter((c) =>
      c.label.toLowerCase().includes(dropdownSearch.trim().toLowerCase())
    );
    const currentLabel = typeof value === "string" ? value : "";

    return (
      <div className="relative sm:max-w-md" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          style={{
            borderColor: dropdownOpen || currentLabel ? primaryColor : "rgba(25,25,25,0.22)",
            color: textColor,
          }}
          className="flex w-full items-center justify-between border-b-2 bg-transparent pb-3 text-left text-xl outline-none transition-colors sm:text-2xl"
        >
          <span className={currentLabel ? "" : "text-black/30"}>
            {currentLabel || "Type or select an option"}
          </span>
          <ChevronDown
            className={`h-5 w-5 text-ink-muted transition-transform ${
              dropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-white shadow-elevated"
            >
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="h-4 w-4 text-ink-subtle" />
                <input
                  type="text"
                  autoFocus
                  value={dropdownSearch}
                  onChange={(e) => setDropdownSearch(e.target.value)}
                  placeholder="Search options..."
                  className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle"
                />
              </div>
              <div className="max-h-60 overflow-y-auto p-1.5">
                {filteredChoices.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-ink-muted">
                    No matching options
                  </p>
                ) : (
                  filteredChoices.map((choice) => {
                    const selected = currentLabel === choice.label;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => {
                          onChange(choice.label);
                          setDropdownOpen(false);
                          scheduleAutoAdvance(choice.label, 180);
                        }}
                        style={{
                          backgroundColor: selected ? `${primaryColor}12` : undefined,
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-canvas"
                      >
                        <span>{choice.label}</span>
                        {selected && (
                          <Check className="h-4 w-4" style={{ color: primaryColor }} />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (question.type === "yes_no") {
    const selectedStr = typeof value === "string" ? value : "";
    return (
      <div>
        <div className="grid max-w-md grid-cols-2 gap-3">
          {(
            [
              { key: "Y", value: "Yes" },
              { key: "N", value: "No" },
            ] as const
          ).map((opt) => {
            const isSelected = selectedStr.toLowerCase() === opt.value.toLowerCase();
            return (
              <motion.button
                key={opt.value}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  onChange(opt.value);
                  scheduleAutoAdvance(opt.value, 200);
                }}
                style={{
                  borderColor: isSelected ? primaryColor : "rgba(25,25,25,0.18)",
                  backgroundColor: isSelected ? `${primaryColor}14` : "rgba(255,255,255,0.88)",
                }}
                className="flex items-center justify-between rounded-xl border px-4 py-4 text-left transition-all hover:border-black/35"
              >
                <div className="flex items-center gap-3">
                  <span
                    style={{
                      backgroundColor: isSelected ? primaryColor : "transparent",
                      borderColor: isSelected ? primaryColor : "rgba(25,25,25,0.24)",
                      color: isSelected ? "#FFFFFF" : textColor,
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-md border text-xs font-bold transition-colors"
                  >
                    {opt.key}
                  </span>
                  <span className="text-lg font-medium" style={{ color: textColor }}>
                    {opt.value}
                  </span>
                </div>
                {isSelected && (
                  <Check className="h-4 w-4" style={{ color: primaryColor }} />
                )}
              </motion.button>
            );
          })}
        </div>
        <p className="mt-2.5 hidden text-[11px] opacity-45 sm:block">
          Tip: Press <strong className="font-semibold">Y</strong> or{" "}
          <strong className="font-semibold">N</strong>
        </p>
      </div>
    );
  }

  // Rating
  const maxRating = settings.max_rating || 5;
  const shape = settings.rating_shape || "star";
  const currentNum = typeof value === "number" ? value : Number(value) || 0;
  const activeDisplay = hoveredRating ?? currentNum;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        {Array.from({ length: maxRating }, (_, idx) => idx + 1).map((score) => {
          const filled = score <= activeDisplay;
          const exactSelected = score === currentNum;

          if (shape === "number") {
            return (
              <motion.button
                key={score}
                type="button"
                whileTap={{ scale: 0.94 }}
                onMouseEnter={() => setHoveredRating(score)}
                onMouseLeave={() => setHoveredRating(null)}
                onClick={() => {
                  onChange(score);
                  scheduleAutoAdvance(score, 220);
                }}
                style={{
                  borderColor: exactSelected ? primaryColor : "rgba(25,25,25,0.18)",
                  backgroundColor: exactSelected
                    ? primaryColor
                    : filled
                    ? `${primaryColor}18`
                    : "rgba(255,255,255,0.88)",
                  color: exactSelected ? "#FFFFFF" : textColor,
                }}
                className="flex h-12 w-12 items-center justify-center rounded-xl border text-base font-semibold tabular-nums transition-all hover:scale-105"
              >
                {score}
              </motion.button>
            );
          }

          return (
            <motion.button
              key={score}
              type="button"
              whileTap={{ scale: 0.92 }}
              onMouseEnter={() => setHoveredRating(score)}
              onMouseLeave={() => setHoveredRating(null)}
              onClick={() => {
                onChange(score);
                scheduleAutoAdvance(score, 220);
              }}
              aria-label={`Rate ${score} out of ${maxRating}`}
              className="group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition-transform hover:scale-110"
            >
              <Star
                className="h-9 w-9 transition-colors sm:h-10 sm:w-10"
                style={{
                  color: filled ? primaryColor : "rgba(25,25,25,0.22)",
                  fill: filled ? primaryColor : "transparent",
                }}
              />
              <span className="text-[11px] font-medium tabular-nums text-ink-muted">
                {score}
              </span>
            </motion.button>
          );
        })}
      </div>
      <p className="mt-2.5 hidden text-[11px] opacity-45 sm:block">
        Tip: Press keys <strong className="font-semibold">1–{maxRating}</strong> to rate
      </p>
    </div>
  );
}
