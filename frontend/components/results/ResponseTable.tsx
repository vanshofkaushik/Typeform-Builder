"use client";

import React from "react";
import { Eye } from "lucide-react";
import type { Question, ResponseRecord } from "@/types/form";

interface ResponseTableProps {
  questions: Question[];
  responses: ResponseRecord[];
  onInspectResponse: (responseId: string) => void;
}

export function ResponseTable({
  questions,
  responses,
  onInspectResponse,
}: ResponseTableProps) {
  const sortedQuestions = [...questions].sort((a, b) => a.position - b.position);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <th className="sticky left-0 z-10 whitespace-nowrap bg-canvas/95 px-4 py-3 backdrop-blur">
                Submitted
              </th>
              {sortedQuestions.map((q) => (
                <th key={q.id} className="min-w-[140px] max-w-[200px] truncate px-4 py-3">
                  {q.title}
                </th>
              ))}
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {responses.map((resp) => {
              const ansByQid = new Map(
                resp.answers.map((a) => [a.question_id, a.answer_text || ""])
              );
              return (
                <tr
                  key={resp.id}
                  onClick={() => onInspectResponse(resp.id)}
                  className="group cursor-pointer transition-colors hover:bg-canvas/55"
                >
                  <td className="sticky left-0 z-10 whitespace-nowrap bg-white px-4 py-3.5 text-xs tabular-nums text-ink-muted group-hover:bg-canvas/55">
                    {new Date(resp.submitted_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  {sortedQuestions.map((q) => {
                    const val = ansByQid.get(q.id);
                    return (
                      <td key={q.id} className="max-w-[220px] truncate px-4 py-3.5 text-xs text-ink">
                        {val ? (
                          val
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectResponse(resp.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                    >
                      <Eye className="h-3.5 w-3.5 text-ink-muted" />
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
