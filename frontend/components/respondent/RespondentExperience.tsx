"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  RotateCcw,
} from "lucide-react";
import type { AnswerValue, FormTheme, Question } from "@/types/form";
import { validateQuestionAnswer } from "@/lib/validation";
import { QuestionInput } from "@/components/respondent/QuestionInput";
import { parseApiError, publicApi } from "@/lib/api";

interface RespondentExperienceProps {
  formTitle: string;
  formDescription?: string;
  slug: string;
  questions: Question[];
  theme: FormTheme;
  isPreview?: boolean;
  onClosePreview?: () => void;
}

export function RespondentExperience({
  formTitle,
  slug,
  questions,
  theme,
  isPreview = false,
  onClosePreview,
}: RespondentExperienceProps) {
  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.position - b.position),
    [questions]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState<string>(() => crypto.randomUUID());

  const submittingRef = useRef(false);

  const primaryColor = theme?.primary_color || "#6D4AFF";
  const backgroundColor = theme?.background_color || "#FFFFFF";
  const textColor = theme?.text_color || "#191919";
  const showProgressBar = theme?.show_progress_bar ?? true;
  const showNumbers = theme?.show_question_numbers ?? true;

  const currentQuestion = sortedQuestions[currentIndex];
  const totalQuestions = sortedQuestions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // Keep index in bounds if preview questions change
  useEffect(() => {
    if (currentIndex >= totalQuestions && totalQuestions > 0) {
      setCurrentIndex(totalQuestions - 1);
    }
  }, [currentIndex, totalQuestions]);

  const progressPercent = useMemo(() => {
    if (submitted) return 100;
    if (totalQuestions === 0) return 0;
    return Math.round(((currentIndex + 1) / totalQuestions) * 100);
  }, [currentIndex, totalQuestions, submitted]);

  const handleRestart = () => {
    setAnswers({});
    setCurrentIndex(0);
    setDirection(-1);
    setErrorMsg(null);
    setSubmitted(false);
    setSubmissionId(crypto.randomUUID());
  };

  const handleAnswerChange = useCallback(
    (questionId: string, val: AnswerValue) => {
      setAnswers((prev) => ({ ...prev, [questionId]: val }));
      setErrorMsg(null);
    },
    []
  );

  const goPrevious = useCallback(() => {
    if (currentIndex <= 0 || submitting) return;
    setErrorMsg(null);
    setDirection(-1);
    setCurrentIndex((prev) => prev - 1);
  }, [currentIndex, submitting]);

  const submitForm = useCallback(
    async (latestAnswers: Record<string, AnswerValue>) => {
      if (submittingRef.current) return;

      // Validate all questions before sending
      for (let i = 0; i < sortedQuestions.length; i += 1) {
        const q = sortedQuestions[i];
        const err = validateQuestionAnswer(q, latestAnswers[q.id]);
        if (err) {
          setDirection(i < currentIndex ? -1 : 1);
          setCurrentIndex(i);
          setErrorMsg(err);
          return;
        }
      }

      if (isPreview) {
        setSubmitted(true);
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);
      setErrorMsg(null);

      try {
        await publicApi.submitResponse(slug, {
          submission_id: submissionId,
          answers: sortedQuestions.map((q) => ({
            question_id: q.id,
            value: latestAnswers[q.id] ?? null,
          })),
        });
        setSubmitted(true);
      } catch (err) {
        const parsed = parseApiError(err);
        if (parsed.fieldErrors.length > 0) {
          const firstErr = parsed.fieldErrors[0];
          const errIndex = sortedQuestions.findIndex((q) => q.id === firstErr.question_id);
          if (errIndex >= 0) {
            setCurrentIndex(errIndex);
          }
          setErrorMsg(firstErr.message);
        } else {
          setErrorMsg(parsed.message);
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [sortedQuestions, currentIndex, isPreview, slug, submissionId]
  );

  const goNext = useCallback(
    (overrideValue?: AnswerValue) => {
      if (!currentQuestion || submitting) return;

      const effectiveValue =
        overrideValue !== undefined ? overrideValue : answers[currentQuestion.id];
      const latestAnswers =
        overrideValue !== undefined
          ? { ...answers, [currentQuestion.id]: overrideValue }
          : answers;

      const validationError = validateQuestionAnswer(currentQuestion, effectiveValue);
      if (validationError) {
        setErrorMsg(validationError);
        return;
      }

      setErrorMsg(null);
      if (isLastQuestion) {
        void submitForm(latestAnswers);
      } else {
        setDirection(1);
        setCurrentIndex((prev) => prev + 1);
      }
    },
    [currentQuestion, submitting, answers, isLastQuestion, submitForm]
  );

  // Global ArrowUp / ArrowDown & Enter navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitted) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTextarea = tag === "TEXTAREA";
      const isNumberInput =
        tag === "INPUT" && (target as HTMLInputElement).type === "number";

      if (e.key === "ArrowUp" && !isTextarea && !isNumberInput) {
        e.preventDefault();
        goPrevious();
      } else if (e.key === "ArrowDown" && !isTextarea && !isNumberInput) {
        e.preventDefault();
        goNext();
      } else if (
        e.key === "Enter" &&
        !e.shiftKey &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "BUTTON"
      ) {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitted, goPrevious, goNext]);

  if (totalQuestions === 0) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor, color: textColor }}
      >
        <p className="font-display text-xl font-semibold">This form has no questions yet.</p>
        {onClosePreview && (
          <button
            type="button"
            onClick={onClosePreview}
            className="mt-4 rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink"
          >
            Back to builder
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen flex-col justify-between overflow-hidden transition-colors"
      style={{ backgroundColor, color: textColor }}
    >
      {/* Top Progress Bar */}
      {showProgressBar && (
        <div className="fixed left-0 right-0 top-0 z-30 h-[3px] bg-black/[0.06]">
          <motion.div
            className="h-full"
            style={{ backgroundColor: primaryColor }}
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      )}

      {/* Subtle Top Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-4 sm:px-10">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-sm font-semibold tracking-tight opacity-75">
            {formTitle}
          </span>
          {isPreview && (
            <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              Live Preview
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {!submitted && showProgressBar && (
            <span className="hidden rounded-full border border-black/10 bg-white/70 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-muted backdrop-blur sm:inline-flex">
              {progressPercent}% completed
            </span>
          )}
          {onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="rounded-xl border border-border bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-canvas"
            >
              Exit preview
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Question Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-10 sm:px-10">
        <AnimatePresence mode="wait" custom={direction}>
          {submitted ? (
            <motion.div
              key="thank-you-screen"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="py-8"
            >
              <motion.div
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.08, type: "spring", stiffness: 260, damping: 20 }}
                className="inline-flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: primaryColor }}
              >
                <CheckCircle2 className="h-7 w-7" />
              </motion.div>

              <h1 className="mt-6 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {theme?.thank_you_title || "Thank you for your response!"}
              </h1>
              <p className="mt-3 max-w-lg text-base leading-relaxed opacity-75 sm:text-lg">
                {theme?.thank_you_description || "Your submission has been recorded."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-canvas"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isPreview ? "Restart preview" : "Submit another response"}
                </button>
                {onClosePreview && (
                  <button
                    type="button"
                    onClick={onClosePreview}
                    style={{ backgroundColor: primaryColor }}
                    className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
                  >
                    Return to builder
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={currentQuestion.id}
              custom={direction}
              initial={{ opacity: 0, y: direction * 34 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction * -34 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Question Number */}
              <div className="mb-3 flex items-center gap-2">
                {showNumbers && (
                  <span
                    className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums"
                    style={{ color: primaryColor }}
                  >
                    {currentIndex + 1}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
                <span className="text-xs font-medium tabular-nums opacity-50">
                  Question {currentIndex + 1} of {totalQuestions}
                </span>
              </div>

              {/* Question Title */}
              <h2 className="font-display text-2xl font-medium leading-[1.28] tracking-[-0.02em] sm:text-[32px]">
                {currentQuestion.title}
                {currentQuestion.required && (
                  <span className="ml-1.5 text-rose-500" aria-label="Required">
                    *
                  </span>
                )}
              </h2>

              {/* Optional Description */}
              {currentQuestion.description && (
                <p className="mt-3 text-base leading-relaxed opacity-68 sm:text-lg">
                  {currentQuestion.description}
                </p>
              )}

              {/* Input Control */}
              <div className="mt-8">
                <QuestionInput
                  question={currentQuestion}
                  value={answers[currentQuestion.id] ?? null}
                  onChange={(val) => handleAnswerChange(currentQuestion.id, val)}
                  onSubmitStep={goNext}
                  primaryColor={primaryColor}
                  textColor={textColor}
                />
              </div>

              {/* Validation Error */}
              <AnimatePresence>
                {errorMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80"
                    role="alert"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action Button + Keyboard Hint */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => goNext()}
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                >
                  {submitting ? (
                    "Submitting..."
                  ) : isLastQuestion ? (
                    <>
                      {theme?.submit_text || "Submit"}
                      <Check className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      {theme?.button_text || "OK"}
                      <Check className="h-4 w-4" />
                    </>
                  )}
                </button>

                <span className="hidden items-center gap-1.5 text-xs opacity-60 sm:inline-flex">
                  press{" "}
                  <kbd className="rounded border border-black/15 bg-white/80 px-1.5 py-0.5 font-sans text-[11px] font-semibold">
                    Enter
                  </kbd>
                  <CornerDownLeft className="h-3 w-3" />
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation Controls */}
      {!submitted && (
        <footer className="relative z-20 flex items-center justify-between px-6 py-5 sm:px-10">
          <div className="text-xs opacity-45">
            {isPreview ? "Preview mode — submissions are not stored" : "Powered by Typeform Studio"}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-white/95 p-1 shadow-card backdrop-blur">
            <button
              type="button"
              disabled={currentIndex === 0 || submitting}
              onClick={goPrevious}
              aria-label="Previous question"
              title="Previous (Up arrow)"
              className="rounded-lg p-1.5 text-ink transition-colors hover:bg-canvas disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <div className="h-4 w-px bg-border" />
            <button
              type="button"
              disabled={submitting}
              onClick={() => goNext()}
              aria-label="Next question"
              title="Next (Down arrow)"
              className="rounded-lg p-1.5 text-ink transition-colors hover:bg-canvas disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
