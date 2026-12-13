"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Star } from "lucide-react";
import type { QuestionStat } from "@/types/form";
import { QuestionTypeIcon } from "@/components/ui/QuestionTypeIcon";
import { QUESTION_TYPE_MAP } from "@/lib/questionMeta";

interface AnalyticsChartsProps {
  questionStats: QuestionStat[];
}

const BAR_COLORS = ["#6D4AFF", "#8B6FFF", "#A592FF", "#5B38E8", "#0D9488", "#2563EB"];

export function AnalyticsCharts({ questionStats }: AnalyticsChartsProps) {
  if (questionStats.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {questionStats.map((stat, idx) => {
        const typeLabel = QUESTION_TYPE_MAP[stat.type]?.label || stat.type;
        const hasChart =
          (stat.type === "multiple_choice" ||
            stat.type === "dropdown" ||
            stat.type === "yes_no" ||
            stat.type === "rating") &&
          stat.distribution.length > 0;

        return (
          <div
            key={stat.question_id}
            className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-card"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <QuestionTypeIcon type={stat.type} size="sm" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Q{idx + 1} · {typeLabel}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-ink">
                      {stat.title}
                    </h3>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-canvas px-2.5 py-1 text-xs font-medium text-ink-muted">
                  {stat.total_answers} {stat.total_answers === 1 ? "answer" : "answers"}
                </span>
              </div>

              {/* Rating summary */}
              {stat.type === "rating" && (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-brand-soft/60 px-4 py-3">
                  <Star className="h-5 w-5 fill-brand text-brand" />
                  <div>
                    <p className="font-display text-xl font-bold text-ink">
                      {stat.average !== null && stat.average !== undefined
                        ? stat.average.toFixed(2)
                        : "—"}
                    </p>
                    <p className="text-[11px] text-ink-muted">Average rating</p>
                  </div>
                </div>
              )}

              {/* Number summary */}
              {stat.type === "number" && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-canvas px-3 py-2.5">
                    <p className="text-[11px] text-ink-muted">Average</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-ink">
                      {stat.average !== null && stat.average !== undefined
                        ? stat.average
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-canvas px-3 py-2.5">
                    <p className="text-[11px] text-ink-muted">Min</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-ink">
                      {stat.min_value !== null && stat.min_value !== undefined
                        ? stat.min_value
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-canvas px-3 py-2.5">
                    <p className="text-[11px] text-ink-muted">Max</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-ink">
                      {stat.max_value !== null && stat.max_value !== undefined
                        ? stat.max_value
                        : "—"}
                    </p>
                  </div>
                </div>
              )}

              {/* Distribution Chart + Bars */}
              {hasChart && (
                <div className="mt-5 space-y-4">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={stat.distribution}
                        margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          stroke="#F0F0ED"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#6B6B6B" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#9A9A9A" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(109, 74, 255, 0.05)" }}
                          formatter={(val) => [`${val} responses`, "Count"]}
                          contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #E6E6E3",
                            boxShadow: "0 8px 24px rgba(25, 25, 25, 0.08)",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                          {stat.distribution.map((entry, barIdx) => (
                            <Cell
                              key={entry.label}
                              fill={
                                stat.type === "yes_no"
                                  ? entry.label === "Yes"
                                    ? "#059669"
                                    : "#E11D48"
                                  : BAR_COLORS[barIdx % BAR_COLORS.length]
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2">
                    {stat.distribution.map((item) => (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-ink">
                            {stat.type === "rating" ? `${item.label} ★` : item.label}
                          </span>
                          <span className="shrink-0 text-ink-muted">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.percentage}%`,
                              backgroundColor:
                                stat.type === "yes_no" && item.label === "No"
                                  ? "#E11D48"
                                  : stat.type === "yes_no" && item.label === "Yes"
                                  ? "#059669"
                                  : "#6D4AFF",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Text / Email Recent Answers */}
              {!hasChart && (
                <div className="mt-4 space-y-2">
                  {stat.recent_answers.length === 0 ? (
                    <p className="rounded-xl bg-canvas px-3 py-4 text-center text-xs text-ink-muted">
                      No responses recorded for this question yet.
                    </p>
                  ) : (
                    stat.recent_answers.slice(0, 4).map((ans, aIdx) => (
                      <div
                        key={`${stat.question_id}-${aIdx}`}
                        className="rounded-xl border border-border bg-canvas/50 px-3.5 py-2.5 text-xs leading-relaxed text-ink"
                      >
                        {ans}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
