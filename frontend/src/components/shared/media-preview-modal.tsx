"use client";

import { ChevronLeft, ChevronRight, Download, ExternalLink, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { downloadFile, formatBytes, formatDate } from "@/lib/utils";
import { useProject } from "@/hooks/queries";
import type { MediaItem } from "@/types";
import { aspectToCssLocal } from "./aspect";
import { DemoBadge } from "./badges";
import { MediaImage } from "./media-image";
import { RealVideo } from "./real-video";
import { VideoPlayer } from "./video-player";

export function downloadMedia(item: MediaItem, toast: ReturnType<typeof useToast>["toast"]) {
  // The signed link makes the server send the file as an attachment.
  downloadFile(item.downloadUrl, item.name);
  toast({ title: "Download started", description: item.name });
}

interface Props {
  items: MediaItem[];
  index: number | null;
  onIndex: (i: number | null) => void;
  onDelete?: (item: MediaItem) => void;
}

export function MediaPreviewModal({ items, index, onIndex, onDelete }: Props) {
  const { toast } = useToast();
    const item = index !== null ? items[index] : null;

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, items.length, onIndex]);

  const { data: project } = useProject(item?.projectId);

  return (
    <Modal open={!!item} onClose={() => onIndex(null)} title={item?.name ?? "Preview"} size="xl" hideHeader>
      {item && (
        <div className="grid md:grid-cols-[1fr_300px]">
          <div className="relative flex min-h-[320px] items-center justify-center bg-canvas p-4">
            {item.kind === "video" && item.mimeType.startsWith("video/") ? (
              <RealVideo src={item.url} poster={item.thumbnailUrl} aspect={aspectToCssLocal(item.aspect)} title={item.name} className="max-h-[70vh] w-full max-w-2xl" />
            ) : item.kind === "video" ? (
              <VideoPlayer poster={item.url} aspect={aspectToCssLocal(item.aspect)} duration={item.duration ?? 8} title={item.name} className="max-h-[70vh] w-full max-w-2xl" />
            ) : (
              <MediaImage src={item.url} alt={item.prompt ?? item.name} className="max-h-[70vh] rounded-md object-contain" />
            )}
            {index !== null && index > 0 && (
              <button onClick={() => onIndex(index - 1)} aria-label="Previous item" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-elevated/90 p-2 hover:bg-elevated">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {index !== null && index < items.length - 1 && (
              <button onClick={() => onIndex(index + 1)} aria-label="Next item" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-elevated/90 p-2 hover:bg-elevated">
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
          <aside className="flex flex-col gap-4 border-t border-line p-5 md:border-l md:border-t-0">
            <div>
              <h2 className="break-words text-h3">{item.name}</h2>
              {item.isDemo && (
                <div className="mt-2">
                  <DemoBadge />
                </div>
              )}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-small">
              <dt className="text-ink-muted">Type</dt>
              <dd className="capitalize">{item.kind === "uploaded" ? "Uploaded image" : item.kind}</dd>
              <dt className="text-ink-muted">Project</dt>
              <dd>{project?.name ?? "Unknown"}</dd>
              <dt className="text-ink-muted">Ratio</dt>
              <dd>{item.aspect}</dd>
              <dt className="text-ink-muted">Size</dt>
              <dd>{formatBytes(item.sizeBytes)}</dd>
              <dt className="text-ink-muted">Created</dt>
              <dd>{formatDate(item.createdAt)}</dd>
              {item.style && (
                <>
                  <dt className="text-ink-muted">Style</dt>
                  <dd>{item.style}</dd>
                </>
              )}
            </dl>
            {item.prompt && (
              <div>
                <p className="text-small font-semibold text-ink-muted">Prompt</p>
                <p className="mt-1 text-small text-ink-soft">{item.prompt}</p>
              </div>
            )}
            <div className="mt-auto flex flex-col gap-2">
              <Button leftIcon={<Download className="h-4 w-4" />} onClick={() => downloadMedia(item, toast)}>
                Download
              </Button>
              {project && (
                <ButtonLink href={`/projects/${project.id}`} variant="secondary" leftIcon={<ExternalLink className="h-4 w-4" />}>
                  Open project
                </ButtonLink>
              )}
              {onDelete && (
                <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => onDelete(item)}>
                  Delete
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}
    </Modal>
  );
}
