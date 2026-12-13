"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  MessageSquareHeart,
  Sparkles,
  SquarePen,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/hooks/useToast";
import { formsApi, parseApiError } from "@/lib/api";
import type { FormCreatePayload } from "@/types/form";

interface StarterTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  payload: FormCreatePayload;
}

const TEMPLATES: StarterTemplate[] = [
  {
    id: "nps-pulse",
    name: "Product Pulse Check",
    description: "3 quick questions to measure satisfaction and capture product feedback.",
    icon: MessageSquareHeart,
    payload: {
      title: "Product Pulse Check",
      description: "Quick 60-second check-in on how our product is working for you.",
      questions: [
        {
          type: "rating",
          title: "How satisfied are you with our product overall?",
          description: "1 = Not satisfied, 5 = Extremely satisfied",
          required: true,
          position: 0,
          settings_json: { max_rating: 5, rating_shape: "star" },
        },
        {
          type: "multiple_choice",
          title: "Which feature do you use most frequently?",
          description: "",
          required: true,
          position: 1,
          settings_json: {
            choices: [
              { id: "f-1", label: "Form Builder" },
              { id: "f-2", label: "Analytics & Exports" },
              { id: "f-3", label: "Custom Themes" },
            ],
            allow_multiple: false,
          },
        },
        {
          type: "long_text",
          title: "What is one thing we could improve for you?",
          description: "Optional, but we read every single note.",
          required: false,
          position: 2,
          settings_json: { placeholder: "Share your thoughts..." },
        },
      ],
    },
  },
  {
    id: "event-rsvp",
    name: "Event Registration",
    description: "Collect attendee details, role, and dietary preferences cleanly.",
    icon: Briefcase,
    payload: {
      title: "Event Registration",
      description: "Reserve your seat for our upcoming product showcase.",
      questions: [
        {
          type: "short_text",
          title: "What is your full name?",
          required: true,
          position: 0,
          settings_json: { placeholder: "Alex Morgan" },
        },
        {
          type: "email",
          title: "Where should we send your ticket?",
          required: true,
          position: 1,
          settings_json: { placeholder: "alex@company.com" },
        },
        {
          type: "dropdown",
          title: "Which track are you most interested in?",
          required: true,
          position: 2,
          settings_json: {
            choices: [
              { id: "t-1", label: "Engineering & Architecture" },
              { id: "t-2", label: "Design Systems" },
              { id: "t-3", label: "Product Strategy" },
            ],
          },
        },
        {
          type: "yes_no",
          title: "Will you join us for the networking dinner?",
          required: true,
          position: 3,
          settings_json: {},
        },
      ],
    },
  },
];

export default function CreateFormPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreateBlank = async (e: React.FormEvent) => {
    e.preventDefault();
    const formTitle = title.trim() || "Untitled form";
    setCreating(true);
    try {
      const created = await formsApi.create({
        title: formTitle,
        description: description.trim(),
      });
      showToast({ title: "Form created", variant: "success" });
      router.push(`/builder/${created.id}`);
    } catch (err) {
      showToast({
        title: "Could not create form",
        description: parseApiError(err).message,
        variant: "error",
      });
      setCreating(false);
    }
  };

  const handleUseTemplate = async (template: StarterTemplate) => {
    setCreating(true);
    try {
      const created = await formsApi.create(template.payload);
      showToast({
        title: "Template loaded",
        description: `Created "${created.title}".`,
        variant: "success",
      });
      router.push(`/builder/${created.id}`);
    } catch (err) {
      showToast({
        title: "Could not create form",
        description: parseApiError(err).message,
        variant: "error",
      });
      setCreating(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to workspace
        </Link>

        <div className="mt-4">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Create a new form
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Start from a blank canvas or launch faster with a conversational template.
          </p>
        </div>

        {/* Start from scratch card */}
        <form
          onSubmit={handleCreateBlank}
          className="mt-8 rounded-2xl border border-border bg-white p-6 shadow-card"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <SquarePen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Start from scratch
              </h2>
              <p className="text-xs text-ink-muted">
                Give your form a name and jump straight into the builder.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="form-title" className="block text-xs font-medium text-ink">
                Form title
              </label>
              <input
                id="form-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Onboarding Feedback Survey"
                className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div>
              <label htmlFor="form-desc" className="block text-xs font-medium text-ink">
                Description <span className="text-ink-subtle">(optional)</span>
              </label>
              <textarea
                id="form-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short context for your team or respondents..."
                className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
            >
              {creating ? "Creating..." : "Continue to builder"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Templates */}
        <div className="mt-10">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-muted">
              Quick-start templates
            </h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={creating}
                  onClick={() => handleUseTemplate(tpl)}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-white p-5 text-left shadow-card transition-all hover:border-brand hover:shadow-elevated disabled:opacity-60"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas text-ink transition-colors group-hover:bg-brand-soft group-hover:text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold text-ink">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between text-xs font-medium text-brand">
                    <span>{tpl.payload.questions?.length ?? 0} questions included</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
