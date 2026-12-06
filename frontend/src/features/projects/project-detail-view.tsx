"use client";

import { Clapperboard, FolderX, Image as ImageIcon, MoreHorizontal, Pencil, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityList } from "@/components/shared/activity-list";
import { ProjectStatusBadge } from "@/components/shared/badges";
import { validateImage } from "@/components/shared/file-upload";
import { MediaGrid } from "@/components/shared/media-grid";
import { MediaPreviewModal } from "@/components/shared/media-preview-modal";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dropdown } from "@/components/ui/dropdown";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useAssetMutations, useAssets, useProject, useProjectActivity, useProjectMutations } from "@/hooks/queries";
import { ApiError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { MediaItem, ProjectStatus } from "@/types";
import { RenameProjectDialog } from "./project-dialogs";

type Tab = "assets" | "images" | "videos" | "activity";

export function ProjectDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const project = useProject(id);
  const assets = useAssets({ projectId: id, pageSize: 100 });
  const activity = useProjectActivity(id);
  const { update, remove } = useProjectMutations();
  const { upload, remove: removeAsset } = useAssetMutations();

  const [tab, setTab] = useState<Tab>("assets");
  const [preview, setPreview] = useState<number | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [mediaToDelete, setMediaToDelete] = useState<MediaItem | null>(null);

  if (project.isError) {
    const notFound = project.error instanceof ApiError && project.error.status === 404;
    return notFound ? (
      <EmptyState icon={FolderX} title="Project not found" description="It may have been deleted, or the link is wrong." action={<ButtonLink href="/projects">Back to projects</ButtonLink>} />
    ) : (
      <ErrorState message={project.error.message} onRetry={() => project.refetch()} />
    );
  }
  if (!project.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const p = project.data;
  const all = assets.data?.items ?? [];
  const uploaded = all.filter((m) => m.kind === "uploaded");
  const images = all.filter((m) => m.kind === "image");
  const videos = all.filter((m) => m.kind === "video");
  const acts = activity.data ?? [];
  const list = tab === "assets" ? uploaded : tab === "images" ? images : videos;

  const onUpload = (files: FileList | null) => {
    const picked = Array.from(files ?? []);
    if (!picked.length) return;
    const bad = picked.map(validateImage).find(Boolean);
    if (bad) return toast({ title: "Could not upload", description: bad, tone: "error" });
    upload.mutate(
      { projectId: id, files: picked },
      {
        onSuccess: (items) => {
          toast({ title: items.length === 1 ? "Image uploaded" : `${items.length} images uploaded`, description: items.map((i) => i.name).join(", ") });
          setTab("assets");
        },
        onError: (e) => toast({ title: "Could not upload", description: e.message, tone: "error" }),
      },
    );
    if (fileInput.current) fileInput.current.value = "";
  };

  return (
    <>
      <PageHeader
        title={p.name}
        description={p.description || "No description yet."}
        actions={
          <>
            <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />} loading={upload.isPending} onClick={() => fileInput.current?.click()}>
              Upload asset
            </Button>
            <ButtonLink href={`/image-studio?project=${id}`} leftIcon={<ImageIcon className="h-4 w-4" />}>
              Image Studio
            </ButtonLink>
            <ButtonLink href={`/video-studio?project=${id}`} variant="secondary" leftIcon={<Clapperboard className="h-4 w-4" />}>
              Video Studio
            </ButtonLink>
            <Dropdown
              label="More project actions"
              triggerClassName="flex h-10 w-10 items-center justify-center rounded-md border border-line hover:bg-elevated"
              trigger={<MoreHorizontal className="h-4 w-4" />}
              items={[
                { label: "Rename", icon: Pencil, onSelect: () => setRenaming(true) },
                { label: "Delete project", icon: Trash2, danger: true, separatorBefore: true, onSelect: () => setDeleting(true) },
              ]}
            />
          </>
        }
      />
      <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => onUpload(e.target.files)} />

      <Card className="mb-6 grid gap-4 p-5 sm:grid-cols-4">
        <div>
          <p className="text-small text-ink-muted">Status</p>
          <div className="mt-1.5">
            <ProjectStatusBadge status={p.status} />
          </div>
        </div>
        <Select label="Change status" value={p.status} onChange={(e) => update.mutate({ id, status: e.target.value as ProjectStatus }, { onError: (er) => toast({ title: "Could not update", description: er.message, tone: "error" }) })}>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </Select>
        <div>
          <p className="text-small text-ink-muted">Product</p>
          <p className="mt-1.5 text-body font-semibold">{p.productName || "Not set"}</p>
        </div>
        <div>
          <p className="text-small text-ink-muted">Created</p>
          <p className="mt-1.5 text-body font-semibold">{formatDate(p.createdAt)}</p>
        </div>
      </Card>

      <Tabs
        label="Project sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "assets", label: "Uploaded assets", count: uploaded.length },
          { id: "images", label: "Generated images", count: images.length },
          { id: "videos", label: "Generated videos", count: videos.length },
          { id: "activity", label: "Activity", count: acts.length },
        ]}
      />

      <div className="mt-5">
        {assets.isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        ) : assets.isError ? (
          <ErrorState message={assets.error.message} onRetry={() => assets.refetch()} compact />
        ) : tab === "activity" ? (
          acts.length ? (
            <Card>
              <ActivityList items={acts} showProject={false} />
            </Card>
          ) : (
            <EmptyState icon={Clapperboard} title="No activity yet" description="Generation requests for this project will appear here." />
          )
        ) : list.length ? (
          <MediaGrid items={list} onOpen={setPreview} onDelete={setMediaToDelete} />
        ) : tab === "assets" ? (
          <EmptyState icon={Upload} title="Drag a product photo here" description="Upload the original photo you want to advertise." action={<Button onClick={() => fileInput.current?.click()}>Upload asset</Button>} />
        ) : (
          <EmptyState
            icon={tab === "images" ? ImageIcon : Clapperboard}
            title={tab === "images" ? "No generated images yet" : "No generated videos yet"}
            description="Generated results appear here once AI providers are connected."
            action={<ButtonLink href={`/${tab === "images" ? "image" : "video"}-studio?project=${id}`}>Open {tab === "images" ? "Image" : "Video"} Studio</ButtonLink>}
          />
        )}
      </div>

      <MediaPreviewModal items={list} index={preview} onIndex={setPreview} onDelete={(m) => { setPreview(null); setMediaToDelete(m); }} />
      <RenameProjectDialog open={renaming} onClose={() => setRenaming(false)} projectId={id} currentName={p.name} />
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title="Delete this project?"
        body={`This permanently deletes “${p.name}” and its ${all.length} file${all.length === 1 ? "" : "s"}. This cannot be undone.`}
        confirmLabel="Delete project"
        onConfirm={() =>
          remove.mutate(id, {
            onSuccess: () => {
              toast({ title: "Project deleted", description: p.name });
              router.push("/projects");
            },
            onError: (e) => toast({ title: "Could not delete", description: e.message, tone: "error" }),
          })
        }
      />
      <ConfirmDialog
        open={!!mediaToDelete}
        onClose={() => setMediaToDelete(null)}
        title="Delete this file?"
        body={mediaToDelete ? `“${mediaToDelete.name}” will be permanently deleted.` : ""}
        confirmLabel="Delete file"
        onConfirm={() => {
          if (!mediaToDelete) return;
          const name = mediaToDelete.name;
          removeAsset.mutate(mediaToDelete.id, { onSuccess: () => toast({ title: "File deleted", description: name }), onError: (e) => toast({ title: "Could not delete", description: e.message, tone: "error" }) });
        }}
      />
    </>
  );
}
