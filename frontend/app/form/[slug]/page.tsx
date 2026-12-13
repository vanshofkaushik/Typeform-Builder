"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Lock, RefreshCw } from "lucide-react";
import { RespondentExperience } from "@/components/respondent/RespondentExperience";
import { parseApiError, publicApi } from "@/lib/api";
import type { PublicForm } from "@/types/form";

export default function PublicFormPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [form, setForm] = useState<PublicForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadForm = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setErrorMessage(null);
    setErrorStatus(0);
    try {
      const data = await publicApi.getForm(slug);
      setForm(data);
    } catch (err) {
      const parsed = parseApiError(err);
      setErrorStatus(parsed.status);
      setErrorMessage(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6">
        <div className="w-full max-w-xl animate-pulse space-y-4">
          <div className="h-4 w-24 rounded bg-canvas" />
          <div className="h-8 w-3/4 rounded bg-canvas" />
          <div className="h-4 w-1/2 rounded bg-canvas" />
          <div className="mt-8 h-12 w-full rounded-xl bg-canvas" />
        </div>
      </div>
    );
  }

  if (errorMessage || !form) {
    const isClosed = errorStatus === 403;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-muted">
            {isClosed ? <Lock className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-ink">
            {isClosed ? "Form unavailable" : "Form not found"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {errorMessage || "The form link you followed may be incorrect or no longer active."}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {errorStatus === 0 && (
              <button
                type="button"
                onClick={loadForm}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            )}
            <Link
              href="/dashboard"
              className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Go to workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <RespondentExperience
      formTitle={form.title}
      formDescription={form.description}
      slug={form.slug}
      questions={form.questions}
      theme={form.theme_json}
    />
  );
}
