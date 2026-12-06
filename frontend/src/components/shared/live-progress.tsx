"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Generation } from "@/types";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Real status for a running generation: stage name, progress when the provider reports it, and elapsed time. */
export function LiveProgress({ generation, onCancel, cancelling }: { generation: Generation; onCancel?: () => void; cancelling?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const elapsed = Math.max(0, Math.round((now - new Date(generation.createdAt).getTime()) / 1000));
  const hasValue = typeof generation.progress === "number";
  const isVideo = generation.type === "video";
  const waiting = generation.status === "pending";

  return (
    <div className="flex h-full flex-col justify-center gap-4 p-6" role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-brand-soft" aria-hidden />
        <h2 className="text-h3">{waiting ? "Waiting to start" : generation.stageLabel ?? "Working"}</h2>
      </div>
      {hasValue ? (
        <Progress value={generation.progress as number} label="Generation progress" />
      ) : (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated" aria-hidden>
          <div className="h-full w-1/3 animate-pulse rounded-full bg-brand" />
        </div>
      )}
      <p className="text-small text-ink-muted">
        {generation.label} · {fmt(elapsed)} elapsed{generation.model && generation.model !== "demo" ? ` · ${generation.model}` : ""}
      </p>
      <p className="text-caption text-ink-muted">
        {isVideo ? "Videos can take several minutes. You can leave this page. We will notify you when it is ready." : "This usually takes under a minute."}
        {generation.isDemo ? " Demo mode: the result is a placeholder, not AI output." : ""}
      </p>
      {onCancel && waiting && (
        <div>
          <Button variant="secondary" size="sm" onClick={onCancel} loading={cancelling}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
