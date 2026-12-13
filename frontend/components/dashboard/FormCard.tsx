"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  GlobeLock,
  Link2,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import type { FormSummary } from "@/types/form";
import { StatusBadge } from "@/components/ui/Badge";

interface FormCardProps {
  form: FormSummary;
  onRename: (id: string, newTitle: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onTogglePublish: (form: FormSummary) => Promise<void>;
  onDeleteRequest: (form: FormSummary) => void;
  onCopyLink: (form: FormSummary) => void;
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function FormCard({
  form,
  onRename,
  onDuplicate,
  onTogglePublish,
  onDeleteRequest,
  onCopyLink,
}: FormCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(form.title);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftTitle(form.title);
  }, [form.title]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (editingTitle) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingTitle]);

  const submitRename = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === form.title) {
      setDraftTitle(form.title);
      setEditingTitle(false);
      return;
    }
    setBusy(true);
    try {
      await onRename(form.id, trimmed);
      setEditingTitle(false);
    } finally {
      setBusy(false);
    }
  };

  const accentColor = form.theme_json?.primary_color || "#6D4AFF";
  const bgColor = form.theme_json?.background_color || "#FFFFFF";
  const isPublished = form.status === "published";

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-border bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated">
      {/* Subtle Theme Accent Top Strip */}
      <div
        className="flex items-center justify-between rounded-t-2xl border-b border-border/60 px-5 py-3"
        style={{ backgroundColor: bgColor === "#FFFFFF" ? "#FAFAF8" : bgColor }}
      >
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full ring-2 ring-white"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          <StatusBadge status={form.status} />
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-white hover:text-ink"
            aria-label={`Actions for ${form.title}`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-9 z-20 w-48 rounded-xl border border-border bg-white p-1.5 shadow-elevated"
              >
                <Link
                  href={`/builder/${form.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-ink hover:bg-canvas"
                >
                  <Edit3 className="h-3.5 w-3.5 text-ink-muted" />
                  Edit form
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditingTitle(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink hover:bg-canvas"
                >
                  <Pencil className="h-3.5 w-3.5 text-ink-muted" />
                  Rename
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await onDuplicate(form.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink hover:bg-canvas"
                >
                  <Copy className="h-3.5 w-3.5 text-ink-muted" />
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await onTogglePublish(form);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink hover:bg-canvas"
                >
                  {isPublished ? (
                    <>
                      <GlobeLock className="h-3.5 w-3.5 text-ink-muted" />
                      Unpublish
                    </>
                  ) : (
                    <>
                      <Globe className="h-3.5 w-3.5 text-emerald-600" />
                      Publish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onCopyLink(form);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink hover:bg-canvas"
                >
                  <Link2 className="h-3.5 w-3.5 text-ink-muted" />
                  Copy public URL
                </button>
                <Link
                  href={`/results/${form.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-ink hover:bg-canvas"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-ink-muted" />
                  View responses
                </Link>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteRequest(form);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {editingTitle ? (
            <div className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={draftTitle}
                disabled={busy}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitRename();
                  if (e.key === "Escape") {
                    setDraftTitle(form.title);
                    setEditingTitle(false);
                  }
                }}
                className="w-full rounded-lg border border-brand bg-white px-2.5 py-1 font-display text-base font-semibold text-ink outline-none ring-2 ring-brand/15"
              />
              <button
                type="button"
                disabled={busy}
                onClick={submitRename}
                className="rounded-lg bg-brand p-1.5 text-white hover:bg-brand-hover"
                aria-label="Save title"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDraftTitle(form.title);
                  setEditingTitle(false);
                }}
                className="rounded-lg border border-border p-1.5 text-ink-muted hover:bg-canvas"
                aria-label="Cancel rename"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/builder/${form.id}`}
                className="line-clamp-1 font-display text-base font-bold tracking-tight text-ink transition-colors group-hover:text-brand"
              >
                {form.title}
              </Link>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                title="Rename form"
                className="shrink-0 rounded-md p-1 text-ink-subtle opacity-0 transition-opacity hover:bg-canvas hover:text-ink group-hover:opacity-100"
                aria-label={`Rename ${form.title}`}
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          )}

          <p className="mt-1.5 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-ink-muted">
            {form.description || "No description added yet."}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-5 border-t border-border/80 pt-3.5">
          <div className="flex items-center justify-between text-[11px] tabular-nums text-ink-muted">
            <div className="flex items-center gap-2.5">
              <span>
                <strong className="font-semibold text-ink">{form.response_count}</strong>{" "}
                {form.response_count === 1 ? "response" : "responses"}
              </span>
              <span className="text-border-strong">·</span>
              <span>
                {form.question_count}{" "}
                {form.question_count === 1 ? "question" : "questions"}
              </span>
            </div>
            <span title={`Created ${new Date(form.created_at).toLocaleString()}`}>
              {formatRelativeDate(form.updated_at)}
            </span>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <Link
              href={`/builder/${form.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
            >
              <Edit3 className="h-3.5 w-3.5 text-ink-muted" />
              Builder
            </Link>
            <Link
              href={`/results/${form.id}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
            >
              <BarChart3 className="h-3.5 w-3.5 text-ink-muted" />
              Results
            </Link>
            {isPublished ? (
              <Link
                href={`/form/${form.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Open live public form"
                className="inline-flex items-center justify-center rounded-xl border border-brand-border bg-brand-soft px-2.5 py-2 text-xs font-medium text-brand transition-colors hover:bg-brand hover:text-white"
                aria-label={`Open public form ${form.title}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onTogglePublish(form)}
                title="Publish form"
                className="inline-flex items-center justify-center rounded-xl border border-border bg-canvas px-2.5 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand"
                aria-label={`Publish ${form.title}`}
              >
                <Globe className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
