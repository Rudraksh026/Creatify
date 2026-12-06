import { cn } from "@/lib/utils";

/** Plays a real generated video with the browser's own controls (play, seek, volume, full screen). */
export function RealVideo({ src, poster, title, aspect = "16 / 9", className }: { src: string; poster?: string; title: string; aspect?: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-canvas", className)} style={{ aspectRatio: aspect }}>
      <video src={src} poster={poster} controls playsInline preload="metadata" aria-label={title} className="h-full w-full object-contain" />
    </div>
  );
}
