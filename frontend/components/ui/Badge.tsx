import React from "react";
import type { FormStatus } from "@/types/form";

export function StatusBadge({ status }: { status: FormStatus }) {
  const isPublished = status === "published";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isPublished
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80"
          : "bg-stone-100 text-stone-600 ring-1 ring-inset ring-stone-200/80"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isPublished ? "bg-emerald-500" : "bg-stone-400"
        }`}
      />
      {isPublished ? "Published" : "Draft"}
    </span>
  );
}
