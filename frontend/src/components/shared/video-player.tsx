"use client";

import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { DemoBadge } from "./badges";
import { MediaImage } from "./media-image";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * DEMO player. Phase 1 has no real video files, so this animates the source image and runs a
 * timeline so every control (play, pause, seek, mute, full screen) is real and testable.
 */
export function VideoPlayer({ poster, aspect = "16 / 9", duration = 8, title, className }: { poster: string; aspect?: string; duration?: number; title: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTime((t) => {
        if (t + 0.1 >= duration) {
          setPlaying(false);
          return 0;
        }
        return t + 0.1;
      });
    }, 100);
    return () => clearInterval(id);
  }, [playing, duration]);

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else box.current?.requestFullscreen?.();
  };

  return (
    <div ref={box} className={cn("group relative overflow-hidden rounded-lg border border-line bg-canvas", className)} style={{ aspectRatio: aspect }} role="group" aria-label={`Demo video preview: ${title}`}>
      <div className="absolute inset-0 overflow-hidden">
        <MediaImage src={poster} alt={title} className={cn("demo-pan", !playing && "[animation-play-state:paused]")} />
      </div>
      <div className="absolute left-3 top-3 flex gap-2">
        <DemoBadge label="Demo preview, not a generated video" />
      </div>
      {!playing && (
        <button onClick={() => setPlaying(true)} aria-label="Play preview" className="absolute inset-0 flex items-center justify-center bg-canvas/30 transition-colors hover:bg-canvas/20">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-hover text-ink shadow-dialog">
            <Play className="ml-1 h-7 w-7" fill="currentColor" />
          </span>
        </button>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-canvas/90 to-transparent px-3 pb-2.5 pt-8">
        <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="rounded p-1 text-ink hover:text-brand-soft">
          {playing ? <Pause className="h-5 w-5" fill="currentColor" /> : <Play className="h-5 w-5" fill="currentColor" />}
        </button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={time}
          onChange={(e) => setTime(Number(e.target.value))}
          aria-label="Seek"
          className="h-1 flex-1 cursor-pointer accent-[rgb(var(--violet-primary))]"
        />
        <span className="w-[72px] text-right text-caption tabular-nums text-ink-soft">
          {fmt(time)} / {fmt(duration)}
        </span>
        <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted} className="rounded p-1 text-ink hover:text-brand-soft">
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <button onClick={fullscreen} aria-label="Toggle full screen" className="rounded p-1 text-ink hover:text-brand-soft">
          <Maximize className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
