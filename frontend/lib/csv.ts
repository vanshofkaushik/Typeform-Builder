import type { Question, ResponseRecord } from "@/types/form";

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function exportResponsesToCsv(
  formTitle: string,
  questions: Question[],
  responses: ResponseRecord[]
): void {
  const sortedQuestions = [...questions].sort((a, b) => a.position - b.position);
  const headers = [
    "Response ID",
    "Submitted At",
    "Status",
    ...sortedQuestions.map((q) => q.title),
  ];

  const rows = responses.map((resp) => {
    const answerByQid = new Map(
      resp.answers.map((ans) => [ans.question_id, ans.answer_text ?? ""])
    );
    return [
      resp.id,
      new Date(resp.submitted_at).toISOString(),
      resp.completion_status,
      ...sortedQuestions.map((q) => answerByQid.get(q.id) ?? ""),
    ];
  });

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(","))
    .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName =
    formTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "form";
  link.href = url;
  link.setAttribute("download", `${safeName}-responses.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
