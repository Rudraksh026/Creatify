import type { ReactNode } from "react";
import type { AspectRatio } from "@/types";
import { cn } from "@/lib/utils";

/** Centres content inside a stage and keeps it at the chosen aspect ratio. */
export function AspectStage({ aspect, children, className }: { aspect: AspectRatio; children: ReactNode; className?: string }) {
  const [w, h] = aspect.split(":").map(Number);
  const landscape = w > h;
  return (
    <div className={cn("flex h-[min(60vh,560px)] items-center justify-center rounded-lg border border-line bg-canvas p-3", className)}>
      <div
        className={cn("relative overflow-hidden rounded-md bg-panel", landscape ? "w-full" : "h-full min-w-0 max-w-full")}
        style={{ aspectRatio: `${w} / ${h}` }}
      >
        {children}
      </div>
    </div>
  );
}
