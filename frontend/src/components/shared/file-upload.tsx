"use client";

import { ImagePlus, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn, formatBytes } from "@/lib/utils";
import { MediaImage } from "./media-image";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 10;

export interface PickedFile {
  file: File;
  name: string;
  size: number;
}

export function validateImage(file: File): string | null {
  if (!ACCEPT.includes(file.type)) return "Use a JPG, PNG, or WebP image.";
  if (file.size > MAX_MB * 1024 * 1024) return `This file is ${formatBytes(file.size)}. The limit is ${MAX_MB} MB.`;
  return null;
}

interface Props {
  onFile: (file: File) => void;
  previewUrl?: string | null;
  previewName?: string;
  previewMeta?: string;
  onRemove?: () => void;
  compact?: boolean;
}

export function FileUpload({ onFile, previewUrl, previewName, previewMeta, onRemove, compact }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handle = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const err = validateImage(file);
    setError(err);
    if (!err) onFile(file);
  };

  if (previewUrl) {
    return (
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <div className="aspect-[4/3] bg-canvas">
          <MediaImage src={previewUrl} alt={previewName ?? "Uploaded product image"} className="object-contain" />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-small font-semibold">{previewName}</p>
            {previewMeta && <p className="text-caption text-ink-muted">{previewMeta}</p>}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="ghost" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => input.current?.click()}>
              Replace
            </Button>
            {onRemove && (
              <Button size="sm" variant="ghost" aria-label="Remove image" onClick={onRemove}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <input ref={input} type="file" accept={ACCEPT.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => handle(e.target.files)} />
        {error && (
          <p role="alert" className="border-t border-line px-3 py-2 text-caption text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-lg border border-dashed px-4 text-center transition-colors duration-fast",
          compact ? "py-8" : "py-12",
          over ? "border-brand bg-brand/10" : error ? "border-danger" : "border-line hover:border-brand-soft/60 hover:bg-elevated/40",
        )}
      >
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-elevated text-brand-soft">
          {over ? <UploadCloud className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}
        </span>
        <span className="text-body font-semibold">{over ? "Drop to upload" : "Drag a product photo here, or browse"}</span>
        <span className="mt-1 text-small text-ink-muted">JPG, PNG, or WebP up to {MAX_MB} MB</span>
      </button>
      <input ref={input} type="file" accept={ACCEPT.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => handle(e.target.files)} />
      {error && (
        <p role="alert" className="mt-2 text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
