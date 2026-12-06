"use client";

import { CheckSquare, ChevronLeft, ChevronRight, Library, Search, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MediaGrid } from "@/components/shared/media-grid";
import { MediaPreviewModal } from "@/components/shared/media-preview-modal";
import { Button, ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useAssetMutations, useAssets, useProjects } from "@/hooks/queries";
import { useDebounce } from "@/hooks/use-debounce";
import type { MediaItem, MediaKind } from "@/types";

type Tab = "all" | MediaKind;

export function MediaLibraryView() {
  const params = useSearchParams();
  const { toast } = useToast();
  const { remove, removeMany } = useAssetMutations();

  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [projectId, setProjectId] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<number | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<MediaItem[] | null>(null);
  const dq = useDebounce(q, 250).trim();

  const projects = useProjects({ pageSize: 100, sort: "name" });
  const { data, isLoading, isError, error, refetch } = useAssets({ kind: tab, projectId: projectId === "all" ? undefined : projectId, search: dq || undefined, sort, page, pageSize: 24 });
  const items = data?.items ?? [];
  const counts = data?.tabCounts ?? { all: 0, uploaded: 0, image: 0, video: 0 };
  const filtering = !!dq || projectId !== "all" || tab !== "all";

  const reset = () => setPage(1);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };

  return (
    <>
      <PageHeader
        title="Media Library"
        description="Every photo, image, and video across your projects."
        actions={
          <Button variant={selecting ? "primary" : "secondary"} leftIcon={<CheckSquare className="h-4 w-4" />} onClick={() => (selecting ? stopSelecting() : setSelecting(true))} disabled={!items.length && !selecting}>
            {selecting ? "Done selecting" : "Select"}
          </Button>
        }
      />
      <Tabs
        label="Media type"
        value={tab}
        onChange={(t) => {
          setTab(t);
          reset();
        }}
        tabs={[
          { id: "all", label: "All media", count: counts.all },
          { id: "uploaded", label: "Uploaded images", count: counts.uploaded },
          { id: "image", label: "Generated images", count: counts.image },
          { id: "video", label: "Generated videos", count: counts.video },
        ]}
      />
      <div className="my-5 grid gap-3 md:grid-cols-[1fr_220px_180px]">
        <Input
          label="Search media"
          type="search"
          placeholder="Search by file name"
          leftIcon={<Search className="h-4 w-4" />}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            reset();
          }}
        />
        <Select
          label="Project"
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value);
            reset();
          }}
        >
          <option value="all">All projects</option>
          {projects.data?.items.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name</option>
        </Select>
      </div>

      {selecting && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand/40 bg-brand/10 px-4 py-3" role="status">
          <p className="text-small font-semibold">{selected.length} selected</p>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setSelected(items.map((i) => i.id))}>
              Select all on this page
            </Button>
            <Button size="sm" variant="danger" disabled={!selected.length} leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(items.filter((m) => selected.includes(m.id)))}>
              Delete selected
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : items.length === 0 && !filtering ? (
        <EmptyState icon={Library} title="Your media will appear here" description="Upload a product photo to start your library." action={<ButtonLink href="/image-studio">Open Image Studio</ButtonLink>} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No media matches"
          description="Try different filters or search words."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ("");
                setProjectId("all");
                setTab("all");
                reset();
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <MediaGrid items={items} onOpen={setPreview} onDelete={(m) => setConfirm([m])} selecting={selecting} selected={selected} onToggle={toggle} />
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

      <MediaPreviewModal items={items} index={preview} onIndex={setPreview} onDelete={(m) => { setPreview(null); setConfirm([m]); }} />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm && confirm.length > 1 ? `Delete ${confirm.length} files?` : "Delete this file?"}
        body={confirm ? (confirm.length > 1 ? `These ${confirm.length} files will be permanently deleted.` : `“${confirm[0].name}” will be permanently deleted.`) : ""}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!confirm) return;
          const n = confirm.length;
          const done = () => {
            toast({ title: n > 1 ? `${n} files deleted` : "File deleted" });
            stopSelecting();
          };
          const fail = (e: Error) => toast({ title: "Could not delete", description: e.message, tone: "error" });
          if (n > 1) removeMany.mutate(confirm.map((c) => c.id), { onSuccess: done, onError: fail });
          else remove.mutate(confirm[0].id, { onSuccess: done, onError: fail });
        }}
      />
    </>
  );
}
