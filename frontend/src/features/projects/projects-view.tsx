"use client";

import { ChevronLeft, ChevronRight, FolderPlus, LayoutGrid, List, Plus, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useProjectMutations, useProjects } from "@/hooks/queries";
import { useDebounce } from "@/hooks/use-debounce";
import { createLocalStore, useLocalStore } from "@/lib/local-store";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus } from "@/types";
import { ProjectCard, type ProjectActions } from "./project-card";
import { CreateProjectDialog, RenameProjectDialog } from "./project-dialogs";

const viewStore = createLocalStore<"grid" | "list">("creatify-projects-view", "grid");
const PAGE_SIZE = 12;

export function ProjectsView() {
  const params = useSearchParams();
  const { toast } = useToast();
  const view = useLocalStore(viewStore);
  const { update, remove } = useProjectMutations();

  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState<"all" | ProjectStatus>("all");
  const [sort, setSort] = useState<"updated" | "name" | "created">("updated");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const dq = useDebounce(q, 250).trim();

  const { data, isLoading, isError, error, refetch } = useProjects({ page, pageSize: PAGE_SIZE, search: dq || undefined, status, sort });
  const items = data?.items ?? [];
  const filtersActive = !!dq || status !== "all";

  const actions: ProjectActions = {
    onRename: setRenaming,
    onDelete: setDeleting,
    onStatus: (p, s) =>
      update.mutate({ id: p.id, status: s }, { onSuccess: () => toast({ title: `Marked as ${s}`, description: p.name }), onError: (e) => toast({ title: "Could not update", description: e.message, tone: "error" }) }),
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description="Every product or campaign gets its own project."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
            Create project
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex-1">
          <Input
            label="Search projects"
            type="search"
            placeholder="Search by name"
            leftIcon={<Search className="h-4 w-4" />}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:w-[360px]">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </Select>
          <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="updated">Last updated</option>
            <option value="name">Name</option>
            <option value="created">Created date</option>
          </Select>
        </div>
        <div role="group" aria-label="View" className="flex gap-1 rounded-md border border-line bg-panel p-1">
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              onClick={() => viewStore.set(v)}
              aria-pressed={view === v}
              aria-label={`${v === "grid" ? "Grid" : "List"} view`}
              className={cn("rounded-[6px] p-2 transition-colors", view === v ? "bg-brand-hover text-ink" : "text-ink-muted hover:bg-elevated hover:text-ink")}
            >
              {v === "grid" ? <LayoutGrid className="h-4 w-4" /> : <List className="h-4 w-4" />}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className={cn("grid grid-cols-1 gap-4", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "")}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={view === "grid" ? "h-64" : "h-20"} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data && data.total === 0 && !filtersActive ? (
        <EmptyState icon={FolderPlus} title="Create your first project" description="A project holds a product's photos and every image and video you generate for it." action={<Button onClick={() => setCreating(true)}>Create project</Button>} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No projects match"
          description="Try a different search or clear the filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ("");
                setStatus("all");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <ul className={cn("grid grid-cols-1 gap-4", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "")}>
            {items.map((p) => (
              <ProjectCard key={p.id} project={p} actions={actions} layout={view} />
            ))}
          </ul>
          {data && data.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3">
              <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)} leftIcon={<ChevronLeft className="h-4 w-4" />}>
                Previous
              </Button>
              <span className="text-small text-ink-muted">
                Page {page} of {data.totalPages}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </>
      )}

      <CreateProjectDialog open={creating} onClose={() => setCreating(false)} />
      {renaming && <RenameProjectDialog open onClose={() => setRenaming(null)} projectId={renaming.id} currentName={renaming.name} />}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this project?"
        body={deleting ? `This permanently deletes “${deleting.name}” and its ${deleting.assetCount + deleting.imageCount + deleting.videoCount} file${deleting.assetCount + deleting.imageCount + deleting.videoCount === 1 ? "" : "s"}. This cannot be undone.` : ""}
        confirmLabel="Delete project"
        onConfirm={() => {
          if (!deleting) return;
          const name = deleting.name;
          remove.mutate(deleting.id, { onSuccess: () => toast({ title: "Project deleted", description: name }), onError: (e) => toast({ title: "Could not delete", description: e.message, tone: "error" }) });
        }}
      />
    </>
  );
}
