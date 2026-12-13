"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from "lucide-react";
import type { Question } from "@/types/form";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";

interface QuestionSidebarItemProps {
  question: Question;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function QuestionSidebarItem({
  question,
  index,
  total,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: QuestionSidebarItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex items-center gap-2 rounded-xl border px-2.5 py-2.5 transition-all ${
        isDragging
          ? "border-dashed border-brand/60 bg-brand-soft/30 opacity-40"
          : selected
          ? "border-brand bg-brand-soft/65 shadow-xs"
          : "border-transparent bg-white hover:border-border hover:bg-canvas/70"
      }`}
    >
      {selected && !isDragging && (
        <span
          className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-brand"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded p-0.5 text-ink-subtle opacity-60 hover:bg-canvas hover:text-ink active:cursor-grabbing group-hover:opacity-100"
        aria-label={`Reorder question ${index + 1}`}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        <QuestionTypeIcon type={question.type} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-ink-muted">{index + 1}.</span>
            <p className="truncate text-xs font-medium text-ink">
              {question.title || "Untitled question"}
            </p>
            {question.required && (
              <span className="text-xs font-bold text-rose-500" title="Required">
                *
              </span>
            )}
          </div>
        </div>
      </button>

      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          disabled={index === 0}
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
          title="Move question up"
          className="rounded-md p-1 text-ink-muted hover:bg-white hover:text-ink disabled:opacity-30"
          aria-label="Move question up"
        >
          <ArrowUp className="h-3 w-3" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
          title="Move question down"
          className="rounded-md p-1 text-ink-muted hover:bg-white hover:text-ink disabled:opacity-30"
          aria-label="Move question down"
        >
          <ArrowDown className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          title="Duplicate question"
          className="rounded-md p-1 text-ink-muted hover:bg-white hover:text-ink"
          aria-label="Duplicate question"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          title="Delete question"
          className="rounded-md p-1 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
          aria-label="Delete question"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
