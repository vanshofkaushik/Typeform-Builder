import React from "react";
import {
  AlignLeft,
  ChevronDownSquare,
  Hash,
  ListChecks,
  Mail,
  Star,
  ToggleLeft,
  Type,
} from "lucide-react";
import type { QuestionType } from "@/types/form";
import { QUESTION_TYPE_MAP } from "@/lib/questionMeta";

interface QuestionTypeIconProps {
  type: QuestionType;
  size?: "sm" | "md";
}

const ICON_COMPONENTS: Record<QuestionType, React.ComponentType<{ className?: string }>> = {
  short_text: Type,
  long_text: AlignLeft,
  multiple_choice: ListChecks,
  dropdown: ChevronDownSquare,
  email: Mail,
  number: Hash,
  yes_no: ToggleLeft,
  rating: Star,
};

export function QuestionTypeIcon({ type, size = "sm" }: QuestionTypeIconProps) {
  const meta = QUESTION_TYPE_MAP[type];
  const Icon = ICON_COMPONENTS[type];
  const boxClass = size === "md" ? "h-8 w-8 rounded-lg" : "h-6 w-6 rounded-md";
  const iconClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${boxClass}`}
      style={{ backgroundColor: meta.badgeBg, color: meta.badgeColor }}
    >
      <Icon className={iconClass} />
    </span>
  );
}
