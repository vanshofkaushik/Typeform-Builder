"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Globe, GlobeLock, Link2, X } from "lucide-react";
import type { FormStatus } from "@/types/form";
import { StatusBadge } from "@/components/ui/Badge";

interface ShareModalProps {
  open: boolean;
  formTitle: string;
  slug: string;
  status: FormStatus;
  publishing: boolean;
  onPublishToggle: () => Promise<void>;
  onClose: () => void;
}

export function ShareModal({
  open,
  formTitle,
  slug,
  status,
  publishing,
  onPublishToggle,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const publicUrl = `${origin}/form/${slug}`;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const isPublished = status === "published";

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
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white shadow-elevated"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate font-display text-base font-bold text-ink">
                    Share &ldquo;{formTitle}&rdquo;
                  </h2>
                  <StatusBadge status={status} />
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  Distribute your conversational form via its direct public link.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-canvas hover:text-ink"
                aria-label="Close share modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 px-6 py-5">
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  isPublished
                    ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-800"
                    : "border-amber-200/80 bg-amber-50/70 text-amber-800"
                }`}
              >
                {isPublished
                  ? "This form is live. Anyone with the link below can submit responses without logging in."
                  : "This form is currently in Draft mode. Publish it before sharing so respondents can open and submit it."}
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Link2 className="h-3.5 w-3.5 text-ink-muted" />
                  Public URL
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicUrl}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-xl border border-border bg-canvas px-3 py-2.5 font-mono text-xs text-ink outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      copied
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-border bg-white text-ink hover:bg-canvas"
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy link
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-canvas/40 px-6 py-3.5">
              <button
                type="button"
                disabled={publishing}
                onClick={onPublishToggle}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                  isPublished
                    ? "border border-border bg-white text-ink hover:bg-canvas"
                    : "bg-brand text-white hover:bg-brand-hover"
                }`}
              >
                {isPublished ? (
                  <>
                    <GlobeLock className="h-3.5 w-3.5" />
                    {publishing ? "Updating..." : "Unpublish"}
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    {publishing ? "Publishing..." : "Publish now"}
                  </>
                )}
              </button>

              {isPublished && (
                <a
                  href={`/form/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink/90"
                >
                  Open live form
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
