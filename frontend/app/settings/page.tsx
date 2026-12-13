"use client";

import React, { useState } from "react";
import { Check, Palette, Shield, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/hooks/useToast";

export default function SettingsPage() {
  const { showToast } = useToast();
  const [workspaceName, setWorkspaceName] = useState("Product Workspace");
  const [defaultAccent, setDefaultAccent] = useState("#6D4AFF");
  const [defaultThankYou, setDefaultThankYou] = useState("Thank you for your response!");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    showToast({
      title: "Workspace preferences updated",
      description: "Per-form theme and thank-you screens can also be customized inside each Form Builder.",
      variant: "success",
    });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage your workspace profile and default conversational form preferences.
        </p>

        <form onSubmit={handleSave} className="mt-8 space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-card">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-brand" />
              <h2 className="font-display text-base font-semibold text-ink">General</h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink">Workspace name</label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Default Thank-You headline
                </label>
                <input
                  type="text"
                  value={defaultThankYou}
                  onChange={(e) => setDefaultThankYou(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 shadow-card">
            <div className="flex items-center gap-2.5">
              <Palette className="h-4 w-4 text-brand" />
              <h2 className="font-display text-base font-semibold text-ink">
                Default Brand Accent
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Individual forms can override colors, button text, and thank-you screens in the Form Builder.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {["#6D4AFF", "#191919", "#0D9488", "#2563EB", "#DB2777"].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setDefaultAccent(color)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                    defaultAccent === color ? "border-ink" : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                >
                  {defaultAccent === color && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 shadow-card">
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-ink-muted" />
              <h2 className="font-display text-base font-semibold text-ink">
                Creator Identity
              </h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Running in single-workspace demo mode. Public forms at <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">/form/[slug]</code> are accessible without login when published.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink/90"
            >
              Save preferences
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
