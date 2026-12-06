import { Clapperboard, Image as ImageIcon } from "lucide-react";
import Link from "next/link";
import { formatRelative } from "@/lib/utils";
import type { ActivityItem } from "@/types";
import { GenerationStatusBadge } from "./badges";

export function ActivityList({ items, showProject = true }: { items: ActivityItem[]; showProject?: boolean }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => {
        const Icon = a.type === "image" ? ImageIcon : Clapperboard;
        return (
          <li key={a.id}>
            <Link href={`/projects/${a.projectId}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-elevated/50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-elevated text-brand-soft">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-small font-semibold">{a.label}</span>
                <span className="block truncate text-caption text-ink-muted">
                  {showProject && a.projectName ? `${a.projectName} · ` : ""}
                  {formatRelative(a.createdAt)}
                </span>
              </span>
              <GenerationStatusBadge status={a.status} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
