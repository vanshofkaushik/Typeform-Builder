"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { FormTheme, Question } from "@/types/form";
import { RespondentExperience } from "@/components/respondent/RespondentExperience";

interface BuilderPreviewModalProps {
  open: boolean;
  formTitle: string;
  formDescription: string;
  slug: string;
  questions: Question[];
  theme: FormTheme;
  onClose: () => void;
}

export function BuilderPreviewModal({
  open,
  formTitle,
  formDescription,
  slug,
  questions,
  theme,
  onClose,
}: BuilderPreviewModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-white"
        >
          <RespondentExperience
            formTitle={formTitle}
            formDescription={formDescription}
            slug={slug}
            questions={questions}
            theme={theme}
            isPreview
            onClosePreview={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
