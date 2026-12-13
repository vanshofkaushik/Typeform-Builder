"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Inbox,
  Loader2,
  Table2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";
import { AnalyticsCharts } from "@/components/results/AnalyticsCharts";
import { ResponseTable } from "@/components/results/ResponseTable";
import { formsApi, parseApiError } from "@/lib/api";
import { exportResponsesToCsv } from "@/lib/csv";
import { useToast } from "@/hooks/useToast";
import type {
  FormDetail,
  FormStatsResult,
  ResponseDetailResult,
  ResponseListResult,
} from "@/types/form";

export default function FormResultsPage() {
  const params = useParams<{ id: string }>();
  const formId = params?.id;
  const { showToast } = useToast();

  const [form, setForm] = useState<FormDetail | null>(null);
  const [stats, setStats] = useState<FormStatsResult | null>(null);
  const [responsesData, setResponsesData] = useState<ResponseListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"summary" | "responses">("summary");
  const [selectedResponse, setSelectedResponse] = useState<ResponseDetailResult | null>(
    null
  );
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadAll = useCallback(async () => {
    if (!formId) return;
    setLoading(true);
    setError(null);
    try {
      const [formRes, statsRes, listRes] = await Promise.all([
        formsApi.get(formId),
        formsApi.getStats(formId),
        formsApi.getResponses(formId),
      ]);
      setForm(formRes);
      setStats(statsRes);
      setResponsesData(listRes);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleInspectResponse = async (responseId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await formsApi.getResponseDetail(responseId);
      setSelectedResponse(detail);
    } catch (err) {
      showToast({
        title: "Could not load response",
        description: parseApiError(err).message,
        variant: "error",
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleExportCsv = () => {
    if (!form || !responsesData || responsesData.items.length === 0) {
      showToast({
        title: "No responses to export",
        variant: "info",
      });
      return;
    }
    exportResponsesToCsv(form.title, responsesData.questions, responsesData.items);
    showToast({
      title: "CSV exported",
      description: `Downloaded ${responsesData.items.length} responses.`,
      variant: "success",
    });
  };

  return (
    <AppShell>
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="flex items-center gap-2.5 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
            Loading analytics and responses...
          </div>
        </div>
      ) : error || !form || !stats || !responsesData ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <h2 className="mt-3 font-display text-base font-semibold text-ink">
            Could not load form results
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{error || "Form not found."}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink"
            >
              Retry
            </button>
            <Link
              href="/dashboard"
              className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white"
            >
              Back to workspace
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {/* Top Breadcrumb & Actions */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to workspace
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                  {form.title}
                </h1>
                <StatusBadge status={form.status} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/builder/${form.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-canvas"
              >
                <Edit3 className="h-3.5 w-3.5 text-ink-muted" />
                Edit form
              </Link>
              {form.status === "published" && (
                <Link
                  href={`/form/${form.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-canvas"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                  Open live form
                </Link>
              )}
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink/90"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Total Responses</span>
                <BarChart3 className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {stats.total_responses}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Completed</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {stats.completed_responses}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Latest Submission</span>
                <Calendar className="h-4 w-4 text-ink-subtle" />
              </div>
              <p className="mt-2 font-display text-lg font-semibold text-ink">
                {stats.last_submitted_at
                  ? new Date(stats.last_submitted_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "No submissions yet"}
              </p>
            </div>
          </div>

          {/* Tabs: Summary vs Submissions */}
          <div className="mt-7 flex items-center justify-between">
            <div className="inline-flex rounded-xl border border-border bg-white p-1">
              <button
                type="button"
                onClick={() => setActiveTab("summary")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === "summary"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Insights & Charts
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("responses")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === "responses"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Submissions ({responsesData.total})
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="mt-6">
            {stats.total_responses === 0 ? (
              <EmptyState
                icon={Inbox}
                title="No responses yet"
                description={
                  form.status === "published"
                    ? "Share your public form link to start collecting submissions."
                    : "Publish your form first, then share the public URL to collect responses."
                }
                action={
                  form.status === "published" ? (
                    <Link
                      href={`/form/${form.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover"
                    >
                      Open public form
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link
                      href={`/builder/${form.id}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white"
                    >
                      Go to builder
                    </Link>
                  )
                }
              />
            ) : activeTab === "summary" ? (
              <AnalyticsCharts questionStats={stats.question_stats} />
            ) : (
              <ResponseTable
                questions={responsesData.questions}
                responses={responsesData.items}
                onInspectResponse={handleInspectResponse}
              />
            )}
          </div>
        </div>
      )}

      {/* Individual Response Detail Drawer/Modal */}
      <AnimatePresence>
        {(selectedResponse || loadingDetail) && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedResponse(null)}
              className="fixed inset-0 bg-ink/30 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-white shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-border px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    Response Details
                  </h2>
                  {selectedResponse && (
                    <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                      Submitted{" "}
                      {new Date(selectedResponse.submitted_at).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedResponse && responsesData && responsesData.items.length > 1 && (() => {
                    const idx = responsesData.items.findIndex(
                      (r) => r.id === selectedResponse.id
                    );
                    const hasPrev = idx > 0;
                    const hasNext = idx >= 0 && idx < responsesData.items.length - 1;
                    return (
                      <div className="mr-1 flex items-center gap-1 rounded-lg border border-border bg-canvas/50 p-0.5">
                        <button
                          type="button"
                          disabled={!hasPrev || loadingDetail}
                          onClick={() =>
                            hasPrev &&
                            void handleInspectResponse(responsesData.items[idx - 1].id)
                          }
                          aria-label="Previous response"
                          className="rounded-md p-1 text-ink-muted hover:bg-white hover:text-ink disabled:opacity-30"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-1 text-[11px] font-medium tabular-nums text-ink-muted">
                          {idx + 1}/{responsesData.items.length}
                        </span>
                        <button
                          type="button"
                          disabled={!hasNext || loadingDetail}
                          onClick={() =>
                            hasNext &&
                            void handleInspectResponse(responsesData.items[idx + 1].id)
                          }
                          aria-label="Next response"
                          className="rounded-md p-1 text-ink-muted hover:bg-white hover:text-ink disabled:opacity-30"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => setSelectedResponse(null)}
                    className="rounded-lg p-1.5 text-ink-subtle hover:bg-canvas hover:text-ink"
                    aria-label="Close details"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {loadingDetail && !selectedResponse ? (
                  <div className="flex items-center justify-center py-12 text-xs text-ink-muted">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand" />
                    Loading submission...
                  </div>
                ) : selectedResponse ? (
                  <div className="space-y-4">
                    {selectedResponse.answers.map((ans, idx) => (
                      <div
                        key={ans.id}
                        className="rounded-xl border border-border bg-canvas/40 p-4"
                      >
                        <div className="flex items-center gap-2">
                          {ans.question_type && (
                            <QuestionTypeIcon type={ans.question_type} size="sm" />
                          )}
                          <p className="text-xs font-semibold text-ink-muted">
                            Q{idx + 1}. {ans.question_title || "Question"}
                          </p>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-ink">
                          {ans.answer_text || (
                            <span className="italic text-ink-subtle">No answer provided</span>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
