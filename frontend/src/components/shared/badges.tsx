import { Badge } from "@/components/ui/badge";
import type { GenerationStatus, ProjectStatus } from "@/types";

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const map = {
    draft: { tone: "neutral", label: "Draft" },
    active: { tone: "brand", label: "Active" },
    completed: { tone: "success", label: "Completed" },
    archived: { tone: "outline", label: "Archived" },
  } as const;
  const m = map[status];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function GenerationStatusBadge({ status }: { status: GenerationStatus }) {
  const map = {
    pending: { tone: "warning", label: "Pending", dot: false },
    processing: { tone: "brand", label: "Processing", dot: true },
    completed: { tone: "success", label: "Completed", dot: false },
    failed: { tone: "danger", label: "Failed", dot: false },
    cancelled: { tone: "outline", label: "Cancelled", dot: false },
  } as const;
  const m = map[status];
  return (
    <Badge tone={m.tone} dot={m.dot}>
      {m.label}
    </Badge>
  );
}

export function DemoBadge({ label = "Demo output" }: { label?: string }) {
  return <Badge tone="outline" className="border-warning/50 text-warning">{label}</Badge>;
}
