"use client";

import { Archive, CheckCircle2, ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { Dropdown, type MenuItem } from "@/components/ui/dropdown";
import { ProjectStatusBadge } from "@/components/shared/badges";
import { ProjectThumb } from "@/components/shared/project-thumb";
import { cn, formatRelative } from "@/lib/utils";
import type { Project } from "@/types";

export interface ProjectActions {
  onRename: (p: Project) => void;
  onDelete: (p: Project) => void;
  onStatus: (p: Project, s: Project["status"]) => void;
}

function menu(p: Project, a: ProjectActions): MenuItem[] {
  const items: MenuItem[] = [
    { label: "Open project", icon: ExternalLink, href: `/projects/${p.id}` },
    { label: "Rename", icon: Pencil, onSelect: () => a.onRename(p) },
  ];
  if (p.status !== "completed") items.push({ label: "Mark as completed", icon: CheckCircle2, onSelect: () => a.onStatus(p, "completed") });
  if (p.status !== "archived") items.push({ label: "Archive", icon: Archive, onSelect: () => a.onStatus(p, "archived") });
  else items.push({ label: "Restore to active", icon: CheckCircle2, onSelect: () => a.onStatus(p, "active") });
  items.push({ label: "Delete", icon: Trash2, danger: true, separatorBefore: true, onSelect: () => a.onDelete(p) });
  return items;
}

function MoreMenu({ p, a }: { p: Project; a: ProjectActions }) {
  return (
    <Dropdown
      label={`Actions for ${p.name}`}
      items={menu(p, a)}
      triggerClassName="rounded-md bg-canvas/85 p-1.5 text-ink hover:bg-elevated"
      trigger={<MoreHorizontal className="h-4 w-4" />}
    />
  );
}

export function ProjectCard({ project, actions, layout }: { project: Project; actions: ProjectActions; layout: "grid" | "list" }) {
  if (layout === "list") {
    return (
      <li className="flex items-center gap-4 rounded-lg border border-line bg-card p-3 transition-colors hover:border-ink-muted/50">
        <Link href={`/projects/${project.id}`} className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-canvas" aria-hidden tabIndex={-1}>
          <ProjectThumb src={project.thumbnail} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/projects/${project.id}`} className="block truncate font-semibold hover:text-brand-soft">
            {project.name}
          </Link>
          <p className="truncate text-small text-ink-muted">
            {project.assetCount} asset{project.assetCount === 1 ? "" : "s"} · Updated {formatRelative(project.updatedAt)}
          </p>
        </div>
        <div className="hidden sm:block">
          <ProjectStatusBadge status={project.status} />
        </div>
        <MoreMenu p={project} a={actions} />
      </li>
    );
  }
  return (
    <li className={cn("group relative overflow-hidden rounded-lg border border-line bg-card transition-colors duration-fast hover:border-ink-muted/50")}>
      <Link href={`/projects/${project.id}`} className="block" aria-label={`Open ${project.name}`}>
        <div className="aspect-[4/3] overflow-hidden bg-canvas">
          <ProjectThumb src={project.thumbnail} />
        </div>
      </Link>
      <div className="absolute right-2 top-2">
        <MoreMenu p={project} a={actions} />
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/projects/${project.id}`} className="min-w-0 truncate font-display text-h3 hover:text-brand-soft">
            {project.name}
          </Link>
        </div>
        <ProjectStatusBadge status={project.status} />
        <p className="text-small text-ink-muted">
          {project.assetCount} asset{project.assetCount === 1 ? "" : "s"} · Updated {formatRelative(project.updatedAt)}
        </p>
      </div>
    </li>
  );
}
