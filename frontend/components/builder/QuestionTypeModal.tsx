"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { QUESTION_TYPE_DEFINITIONS } from "@/lib/questionMeta";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";
import type { QuestionType } from "@/types/form";

interface QuestionTypeModalProps {
  open: boolean;
  onSelect: (type: QuestionType) => void;
  onClose: () => void;
}

const GROUPS: Array<{ title: string; types: QuestionType[] }> = [
  { title: "Text & Contact", types: ["short_text", "long_text", "email", "number"] },
  { title: "Choices & Decisions", types: ["multiple_choice", "dropdown", "yes_no", "rating"] },
];

export function QuestionTypeModal({ open, onSelect, onClose }: QuestionTypeModalProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const filteredDefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUESTION_TYPE_DEFINITIONS;
    return QUESTION_TYPE_DEFINITIONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/25 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-elevated"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Add a question
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Pick a question block to append to your conversational flow.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-canvas hover:text-ink"
                aria-label="Close selector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search Filter */}
            <div className="border-b border-border bg-canvas/50 px-6 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search question types..."
                  className="w-full rounded-xl border border-border bg-white py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>

            {/* Groups / Grid */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {filteredDefs.length === 0 ? (
                <p className="py-10 text-center text-xs text-ink-muted">
                  No question types match &ldquo;{query}&rdquo;.
                </p>
              ) : query.trim() ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {filteredDefs.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        onSelect(item.type);
                        onClose();
                      }}
                      className="group flex items-start gap-3 rounded-xl border border-border bg-white p-3.5 text-left transition-all hover:border-brand hover:bg-brand-soft/30"
                    >
                      <QuestionTypeIcon type={item.type} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink group-hover:text-brand">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-snug text-ink-muted">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  {GROUPS.map((group) => {
                    const items = group.types
                      .map((t) => QUESTION_TYPE_DEFINITIONS.find((d) => d.type === t))
                      .filter((d): d is NonNullable<typeof d> => Boolean(d));
                    return (
                      <div key={group.title}>
                        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                          {group.title}
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {items.map((item) => (
                            <button
                              key={item.type}
                              type="button"
                              onClick={() => {
                                onSelect(item.type);
                                onClose();
                              }}
                              className="group flex items-start gap-3 rounded-xl border border-border bg-white p-3.5 text-left transition-all hover:border-brand hover:bg-brand-soft/30"
                            >
                              <QuestionTypeIcon type={item.type} size="md" />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-ink group-hover:text-brand">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-xs leading-snug text-ink-muted">
                                  {item.description}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border bg-canvas/40 px-6 py-2.5 text-[11px] text-ink-subtle">
              <span>Click any block to append it</span>
              <span>
                Press <kbd className="rounded border border-border bg-white px-1.5 py-0.5 font-sans text-[10px] text-ink-muted">Esc</kbd> to close
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
