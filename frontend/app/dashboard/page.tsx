"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  FileText,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { FormCard } from "@/components/dashboard/FormCard";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/hooks/useToast";
import { formsApi, parseApiError } from "@/lib/api";
import type { FormStatus, FormSummary } from "@/types/form";

type FilterTab = "all" | FormStatus;

export default function DashboardPage() {
  const { showToast } = useToast();
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);

  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchForms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await formsApi.list({
        status: filter,
        search: debouncedSearch,
      });
      setForms(res.items);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filter, debouncedSearch]);

  useEffect(() => {
    fetchForms();
  }, [fetchForms]);

  const handleRename = async (id: string, newTitle: string) => {
    try {
      const updated = await formsApi.update(id, { title: newTitle });
      setForms((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, title: updated.title, updated_at: updated.updated_at } : f
        )
      );
      showToast({ title: "Form renamed", variant: "success" });
    } catch (err) {
      showToast({
        title: "Could not rename form",
        description: parseApiError(err).message,
        variant: "error",
      });
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const created = await formsApi.duplicate(id);
      showToast({
        title: "Form duplicated",
        description: `Created "${created.title}" as a draft.`,
        variant: "success",
      });
      await fetchForms();
    } catch (err) {
      showToast({
        title: "Duplication failed",
        description: parseApiError(err).message,
        variant: "error",
      });
    }
  };

  const handleTogglePublish = async (form: FormSummary) => {
    try {
      const updated =
        form.status === "published"
          ? await formsApi.unpublish(form.id)
          : await formsApi.publish(form.id);

      setForms((prev) =>
        prev
          .map((item) =>
            item.id === form.id
              ? { ...item, status: updated.status, updated_at: updated.updated_at }
              : item
          )
          .filter((item) => filter === "all" || item.status === filter)
      );

      showToast({
        title: updated.status === "published" ? "Form published" : "Form unpublished",
        description:
          updated.status === "published"
            ? "Your public link is now live."
            : "Form moved back to draft.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Status update failed",
        description: parseApiError(err).message,
        variant: "error",
      });
    }
  };

  const handleCopyLink = async (form: FormSummary) => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const url = `${origin}/form/${form.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast({
        title: "Public link copied",
        description:
          form.status === "draft"
            ? "Note: publish the form so respondents can submit it."
            : url,
        variant: "success",
      });
    } catch {
      showToast({
        title: "Copy failed",
        description: url,
        variant: "info",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await formsApi.remove(deleteTarget.id);
      setForms((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast({
        title: "Form deleted",
        description: `"${deleteTarget.title}" and its responses were removed.`,
        variant: "success",
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({
        title: "Delete failed",
        description: parseApiError(err).message,
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const totalResponses = forms.reduce((acc, f) => acc + f.response_count, 0);
  const publishedCount = forms.filter((f) => f.status === "published").length;

  return (
    <AppShell>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            My Workspace
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span>Manage your conversational forms and live responses.</span>
            {!loading && !error && (
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-ink">
                <span>{forms.length} {forms.length === 1 ? "form" : "forms"}</span>
                <span className="text-border-strong">·</span>
                <span className="text-emerald-700">{publishedCount} live</span>
                <span className="text-border-strong">·</span>
                <span>{totalResponses} responses</span>
              </span>
            )}
          </div>
        </div>

        <Link
          href="/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" />
          Create new form
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-border bg-white p-1">
          {(
            [
              { key: "all", label: "All" },
              { key: "published", label: "Published" },
              { key: "draft", label: "Draft" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search forms..."
            className="w-full rounded-xl border border-border bg-white py-2 pl-9 pr-4 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
      </div>

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-2xl border border-border bg-white p-5"
              >
                <div className="h-5 w-20 rounded-full bg-canvas" />
                <div className="mt-5 h-5 w-3/4 rounded-md bg-canvas" />
                <div className="mt-2 h-4 w-full rounded-md bg-canvas" />
                <div className="mt-12 h-8 w-full rounded-lg bg-canvas" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <h3 className="mt-3 font-display text-base font-semibold text-ink">
              Failed to load forms
            </h3>
            <p className="mt-1 text-sm text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={fetchForms}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : forms.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={
              search || filter !== "all"
                ? "No matching forms found"
                : "Create your first form"
            }
            description={
              search || filter !== "all"
                ? "Try clearing your search query or switching the status filter."
                : "Start from scratch or choose a ready-to-use conversational template."
            }
            action={
              search || filter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                  className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
                >
                  Reset filters
                </button>
              ) : (
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover"
                >
                  <Plus className="h-4 w-4" />
                  Create form
                </Link>
              )
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {forms.map((form) => (
              <FormCard
                key={form.id}
                form={form}
                onRename={handleRename}
                onDuplicate={handleDuplicate}
                onTogglePublish={handleTogglePublish}
                onDeleteRequest={setDeleteTarget}
                onCopyLink={handleCopyLink}
              />
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this form?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and all ${deleteTarget.response_count} collected responses will be permanently deleted. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete form"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
