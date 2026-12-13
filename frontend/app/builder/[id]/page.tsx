"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Check,
  Cloud,
  CloudOff,
  Eye,
  Globe,
  GripVertical,
  Loader2,
  Plus,
  Share2,
} from "lucide-react";
import { formsApi, parseApiError } from "@/lib/api";
import { createQuestionTemplate } from "@/lib/questionMeta";
import type { FormDetail, FormTheme, Question, QuestionType } from "@/types/form";
import { useToast } from "@/hooks/useToast";
import { StatusBadge } from "@/components/ui/Badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";
import { QuestionSidebarItem } from "@/components/builder/QuestionSidebarItem";
import { QuestionTypeModal } from "@/components/builder/QuestionTypeModal";
import { QuestionCanvas } from "@/components/builder/QuestionCanvas";
import { QuestionSettingsPanel } from "@/components/builder/QuestionSettingsPanel";
import { ShareModal } from "@/components/builder/ShareModal";
import { BuilderPreviewModal } from "@/components/builder/BuilderPreviewModal";

type SaveState = "saved" | "saving" | "dirty" | "error";

export default function FormBuilderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const formId = params?.id;
  const { showToast } = useToast();

  const [form, setForm] = useState<FormDetail | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<FormTheme | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");

  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<"questions" | "canvas" | "settings">(
    "canvas"
  );

  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  const revisionRef = useRef(0);
  const latestPayloadRef = useRef<{
    title: string;
    description: string;
    theme: FormTheme | null;
    questions: Question[];
  }>({ title: "", description: "", theme: null, questions: [] });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchForm = useCallback(async () => {
    if (!formId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await formsApi.get(formId);
      setForm(data);
      setTitle(data.title);
      setDescription(data.description || "");
      setTheme(data.theme_json);
      const sorted = [...data.questions].sort((a, b) => a.position - b.position);
      setQuestions(sorted);
      setSelectedQuestionId(sorted[0]?.id ?? null);
      latestPayloadRef.current = {
        title: data.title,
        description: data.description || "",
        theme: data.theme_json,
        questions: sorted,
      };
      hydratedRef.current = true;
      dirtyRef.current = false;
      setSaveState("saved");
    } catch (err) {
      setLoadError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    fetchForm();
  }, [fetchForm]);

  const persistNow = useCallback(async () => {
    if (!formId || !latestPayloadRef.current.theme) return true;
    const snap = latestPayloadRef.current;
    const saveRevision = revisionRef.current;
    const safeTitle = snap.title.trim() || "Untitled form";
    setSaveState("saving");
    try {
      const updated = await formsApi.update(formId, {
        title: safeTitle,
        description: snap.description,
        theme_json: snap.theme ?? undefined,
        questions: snap.questions.map((q, idx) => ({
          id: q.id,
          type: q.type,
          title: q.title.trim() || "Untitled question",
          description: q.description || "",
          required: q.required,
          position: idx,
          settings_json: q.settings_json || {},
        })),
      });
      setForm(updated);
      if (revisionRef.current === saveRevision) {
        dirtyRef.current = false;
        setSaveState("saved");
      } else {
        setSaveState("dirty");
      }
      return true;
    } catch (err) {
      setSaveState("error");
      showToast({
        title: "Autosave failed",
        description: parseApiError(err).message,
        variant: "error",
      });
      return false;
    }
  }, [formId, showToast]);

  // Warn if user attempts to reload/close tab with pending unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // Debounced autosave when builder state mutates
  useEffect(() => {
    if (!hydratedRef.current || !theme) return;
    latestPayloadRef.current = { title, description, theme, questions };
    if (!dirtyRef.current) return;

    setSaveState("dirty");
    const timer = window.setTimeout(() => {
      void persistNow();
    }, 600);

    return () => window.clearTimeout(timer);
  }, [title, description, theme, questions, persistNow]);

  const markDirty = () => {
    dirtyRef.current = true;
    revisionRef.current += 1;
  };

  const flushAndNavigate = async (href: string) => {
    if (dirtyRef.current) {
      await persistNow();
    }
    router.push(href);
  };

  const selectedQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || null,
    [questions, selectedQuestionId]
  );

  const selectedIndex = useMemo(
    () => questions.findIndex((q) => q.id === selectedQuestionId),
    [questions, selectedQuestionId]
  );

  const handleAddQuestion = (type: QuestionType) => {
    markDirty();
    const newQuestion = createQuestionTemplate(type, questions.length);
    setQuestions((prev) => [...prev, newQuestion]);
    setSelectedQuestionId(newQuestion.id);
    setMobilePane("canvas");
    showToast({ title: "Question added", variant: "success" });
  };

  const handleUpdateQuestion = (updated: Question) => {
    markDirty();
    setQuestions((prev) =>
      prev.map((q) => (q.id === updated.id ? updated : q))
    );
  };

  const handleDuplicateQuestion = (target: Question) => {
    markDirty();
    const idx = questions.findIndex((q) => q.id === target.id);
    const cloned: Question = {
      ...target,
      id: crypto.randomUUID(),
      title: `${target.title} (Copy)`,
      settings_json: structuredClone(target.settings_json || {}),
    };
    const next = [...questions];
    next.splice(idx + 1, 0, cloned);
    const reindexed = next.map((q, pos) => ({ ...q, position: pos }));
    setQuestions(reindexed);
    setSelectedQuestionId(cloned.id);
    showToast({ title: "Question duplicated", variant: "success" });
  };

  const handleConfirmDeleteQuestion = () => {
    if (!deleteTarget) return;
    markDirty();
    const idx = questions.findIndex((q) => q.id === deleteTarget.id);
    const remaining = questions
      .filter((q) => q.id !== deleteTarget.id)
      .map((q, pos) => ({ ...q, position: pos }));
    setQuestions(remaining);
    if (selectedQuestionId === deleteTarget.id) {
      const nextSelected = remaining[Math.min(idx, remaining.length - 1)] ?? null;
      setSelectedQuestionId(nextSelected?.id ?? null);
    }
    setDeleteTarget(null);
    showToast({ title: "Question removed", variant: "success" });
  };

  const handleMoveQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= questions.length) return;
    markDirty();
    setQuestions((prev) =>
      arrayMove(prev, fromIndex, toIndex).map((q, pos) => ({ ...q, position: pos }))
    );
  };

  const activeDragQuestion = useMemo(
    () => questions.find((q) => q.id === activeDragId) || null,
    [questions, activeDragId]
  );

  const activeDragIndex = useMemo(
    () => questions.findIndex((q) => q.id === activeDragId),
    [questions, activeDragId]
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    markDirty();
    setQuestions((prev) => {
      const oldIndex = prev.findIndex((q) => q.id === active.id);
      const newIndex = prev.findIndex((q) => q.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex).map((q, pos) => ({
        ...q,
        position: pos,
      }));
    });
  };

  const handleTogglePublish = async () => {
    if (!form) return;
    if (questions.length === 0) {
      showToast({
        title: "Add at least one question",
        description: "Forms need at least one question before publishing.",
        variant: "error",
      });
      return;
    }
    setPublishing(true);
    try {
      if (dirtyRef.current) {
        const savedOk = await persistNow();
        if (!savedOk) return;
      }
      const updated =
        form.status === "published"
          ? await formsApi.unpublish(form.id)
          : await formsApi.publish(form.id);
      setForm(updated);
      showToast({
        title: updated.status === "published" ? "Form published!" : "Form unpublished",
        description:
          updated.status === "published"
            ? "Respondents can now access the public link."
            : "Your form is now in draft mode.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Action failed",
        description: parseApiError(err).message,
        variant: "error",
      });
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex items-center gap-2.5 text-sm font-medium text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Loading form builder...
        </div>
      </div>
    );
  }

  if (loadError || !form || !theme) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
        <AlertCircle className="h-9 w-9 text-rose-500" />
        <h1 className="mt-3 font-display text-lg font-bold text-ink">
          Unable to open form builder
        </h1>
        <p className="mt-1 text-sm text-ink-muted">{loadError || "Form not found."}</p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={fetchForm}
            className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-ink"
          >
            Retry
          </button>
          <Link
            href="/dashboard"
            className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas text-ink">
      {/* Top Builder Navigation */}
      <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-border bg-white px-3 sm:px-5">
        {/* Left: Back + Editable Title + Save Status */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => void flushAndNavigate("/dashboard")}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={title}
            onChange={(e) => {
              markDirty();
              setTitle(e.target.value);
            }}
            aria-label="Form title"
            className="min-w-0 max-w-[160px] truncate rounded-lg border border-transparent px-2 py-1 font-display text-sm font-semibold text-ink transition-colors hover:border-border focus:border-brand focus:bg-white focus:outline-none sm:max-w-xs"
          />

          <div className="hidden sm:block">
            <StatusBadge status={form.status} />
          </div>

          <div className="hidden items-center gap-1.5 text-xs text-ink-muted md:flex">
            {saveState === "saving" && (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                <span>Saving...</span>
              </>
            )}
            {saveState === "saved" && (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Saved</span>
              </>
            )}
            {saveState === "dirty" && (
              <>
                <Cloud className="h-3.5 w-3.5 text-ink-subtle" />
                <span>Unsaved</span>
              </>
            )}
            {saveState === "error" && (
              <button
                type="button"
                onClick={() => void persistNow()}
                className="inline-flex items-center gap-1 text-rose-600 hover:underline"
              >
                <CloudOff className="h-3.5 w-3.5" />
                Retry save
              </button>
            )}
          </div>
        </div>

        {/* Center Tabs (Desktop) */}
        <div className="hidden items-center gap-1 rounded-xl bg-canvas p-1 md:flex">
          <span className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-ink shadow-xs">
            Create
          </span>
          <button
            type="button"
            onClick={() => void flushAndNavigate(`/results/${form.id}`)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Results ({form.response_count})
          </button>
        </div>

        {/* Right Actions: Preview, Share, Publish */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-canvas"
          >
            <Eye className="h-3.5 w-3.5 text-ink-muted" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-canvas"
          >
            <Share2 className="h-3.5 w-3.5 text-ink-muted" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handleTogglePublish}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
              form.status === "published"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "bg-brand text-white hover:bg-brand-hover"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {publishing
              ? "Working..."
              : form.status === "published"
              ? "Published"
              : "Publish"}
          </button>
        </div>
      </header>

      {/* Mobile Pane Switcher */}
      <div className="grid grid-cols-3 border-b border-border bg-white p-1 lg:hidden">
        {(
          [
            { id: "questions", label: `Questions (${questions.length})` },
            { id: "canvas", label: "Editor" },
            { id: "settings", label: "Settings" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePane(tab.id)}
            className={`rounded-lg py-1.5 text-xs font-semibold ${
              mobilePane === tab.id ? "bg-ink text-white" : "text-ink-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Question List & DnD */}
        <aside
          className={`${
            mobilePane === "questions" ? "flex w-full" : "hidden"
          } shrink-0 flex-col border-r border-border bg-white lg:flex lg:w-72`}
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Questions ({questions.length})
            </span>
            <button
              type="button"
              onClick={() => setTypeModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-ink/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {questions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-4 text-center">
                <p className="text-xs text-ink-muted">No questions yet.</p>
                <button
                  type="button"
                  onClick={() => setTypeModalOpen(true)}
                  className="mt-2 text-xs font-semibold text-brand hover:underline"
                >
                  Add your first question
                </button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveDragId(null)}
              >
                <SortableContext
                  items={questions.map((q) => q.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-1.5">
                    {questions.map((q, idx) => (
                      <QuestionSidebarItem
                        key={q.id}
                        question={q}
                        index={idx}
                        total={questions.length}
                        selected={q.id === selectedQuestionId}
                        onSelect={() => {
                          setSelectedQuestionId(q.id);
                          setMobilePane("canvas");
                        }}
                        onMoveUp={() => handleMoveQuestion(idx, idx - 1)}
                        onMoveDown={() => handleMoveQuestion(idx, idx + 1)}
                        onDuplicate={() => handleDuplicateQuestion(q)}
                        onDelete={() => setDeleteTarget(q)}
                      />
                    ))}
                  </div>
                </SortableContext>
                <DragOverlay>
                  {activeDragQuestion ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-brand bg-white px-3 py-2.5 shadow-elevated ring-2 ring-brand/20">
                      <GripVertical className="h-3.5 w-3.5 text-brand" />
                      <QuestionTypeIcon type={activeDragQuestion.type} size="sm" />
                      <span className="truncate text-xs font-semibold text-ink">
                        {activeDragIndex + 1}. {activeDragQuestion.title || "Untitled question"}
                      </span>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            )}
          </div>

          <div className="border-t border-border p-3">
            <button
              type="button"
              onClick={() => setTypeModalOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong py-2 text-xs font-medium text-ink-muted transition-colors hover:border-brand hover:bg-brand-soft/40 hover:text-brand"
            >
              <Plus className="h-3.5 w-3.5" />
              Add question
            </button>
          </div>
        </aside>

        {/* Center Canvas */}
        <section
          className={`${
            mobilePane === "canvas" ? "flex" : "hidden"
          } bg-studio-dots flex-1 flex-col items-center justify-center overflow-y-auto p-4 sm:p-8 lg:flex`}
        >
          {selectedQuestion ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedQuestion.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="flex w-full justify-center"
              >
                <QuestionCanvas
                  question={selectedQuestion}
                  index={selectedIndex >= 0 ? selectedIndex : 0}
                  totalQuestions={questions.length}
                  theme={theme}
                  onChange={handleUpdateQuestion}
                  onPrevQuestion={() => {
                    if (selectedIndex > 0) {
                      setSelectedQuestionId(questions[selectedIndex - 1].id);
                    }
                  }}
                  onNextQuestion={() => {
                    if (selectedIndex >= 0 && selectedIndex < questions.length - 1) {
                      setSelectedQuestionId(questions[selectedIndex + 1].id);
                    }
                  }}
                  onOpenPreview={() => setPreviewOpen(true)}
                />
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="max-w-md rounded-2xl border border-dashed border-border-strong bg-white p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-ink">
                Start building your form
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Add your first question to begin designing the conversational experience.
              </p>
              <button
                type="button"
                onClick={() => setTypeModalOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover"
              >
                <Plus className="h-4 w-4" />
                Add question
              </button>
            </div>
          )}
        </section>

        {/* Right Sidebar: Question Settings & Design */}
        <aside
          className={`${
            mobilePane === "settings" ? "flex w-full" : "hidden"
          } shrink-0 flex-col border-l border-border bg-white lg:flex lg:w-80`}
        >
          <QuestionSettingsPanel
            question={selectedQuestion}
            theme={theme}
            onUpdateQuestion={handleUpdateQuestion}
            onDuplicateQuestion={handleDuplicateQuestion}
            onDeleteQuestion={setDeleteTarget}
            onUpdateTheme={(nextTheme) => {
              markDirty();
              setTheme(nextTheme);
            }}
          />
        </aside>
      </div>

      {/* Modals */}
      <QuestionTypeModal
        open={typeModalOpen}
        onSelect={handleAddQuestion}
        onClose={() => setTypeModalOpen(false)}
      />

      <ShareModal
        open={shareOpen}
        formTitle={title}
        slug={form.slug}
        status={form.status}
        publishing={publishing}
        onPublishToggle={handleTogglePublish}
        onClose={() => setShareOpen(false)}
      />

      <BuilderPreviewModal
        open={previewOpen}
        formTitle={title}
        formDescription={description}
        slug={form.slug}
        questions={questions}
        theme={theme}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this question?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from this form? Any collected answers tied to this question will also be removed once saved.`
            : ""
        }
        confirmLabel="Delete question"
        destructive
        onConfirm={handleConfirmDeleteQuestion}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
