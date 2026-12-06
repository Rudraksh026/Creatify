"use client";

import { Download, Play, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn, formatBytes } from "@/lib/utils";
import type { MediaItem } from "@/types";
import { DemoBadge } from "./badges";
import { MediaImage } from "./media-image";
import { downloadMedia } from "./media-preview-modal";

interface Props {
  items: MediaItem[];
  onOpen: (index: number) => void;
  onDelete?: (item: MediaItem) => void;
  selecting?: boolean;
  selected?: string[];
  onToggle?: (id: string) => void;
  columns?: string;
}

export function MediaGrid({ items, onOpen, onDelete, selecting, selected = [], onToggle, columns = "grid-cols-2 md:grid-cols-3 xl:grid-cols-4" }: Props) {
  const { toast } = useToast();
  return (
    <ul className={cn("grid gap-4", columns)}>
      {items.map((item, i) => {
        const isSel = selected.includes(item.id);
        return (
          <li key={item.id} className={cn("group relative overflow-hidden rounded-lg border bg-card transition-colors duration-fast", isSel ? "border-brand" : "border-line hover:border-ink-muted/50")}>
            <button
              type="button"
              onClick={() => (selecting ? onToggle?.(item.id) : onOpen(i))}
              aria-label={selecting ? `${isSel ? "Deselect" : "Select"} ${item.name}` : `Preview ${item.name}`}
              aria-pressed={selecting ? isSel : undefined}
              className="relative block aspect-square w-full overflow-hidden bg-canvas"
            >
              <MediaImage src={item.thumbnailUrl} alt={item.prompt ?? item.name} />
              {item.kind === "video" && (
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-canvas/85 px-2 py-0.5 text-caption font-semibold">
                  <Play className="h-3 w-3" fill="currentColor" aria-hidden /> {item.duration ?? 8}s
                </span>
              )}
              {selecting && (
                <span className={cn("absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded border-2 text-[11px] font-bold", isSel ? "border-brand bg-brand-hover" : "border-ink-soft bg-canvas/70")} aria-hidden>
                  {isSel && "✓"}
                </span>
              )}
            </button>
            {!selecting && (
              <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity duration-fast focus-within:opacity-100 group-hover:opacity-100">
                <button onClick={() => downloadMedia(item, toast)} aria-label={`Download ${item.name}`} className="rounded-md bg-canvas/85 p-1.5 hover:bg-elevated">
                  <Download className="h-4 w-4" />
                </button>
                {onDelete && (
                  <button onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`} className="rounded-md bg-canvas/85 p-1.5 text-danger hover:bg-elevated">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            <div className="space-y-1.5 p-3">
              <p className="truncate text-small font-semibold" title={item.name}>
                {item.name}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-muted">
                <span>{item.aspect}</span>
                <span aria-hidden>•</span>
                <span>{formatBytes(item.sizeBytes)}</span>
                {item.isDemo && <DemoBadge label="Demo" />}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
