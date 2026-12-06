import { FolderKanban } from "lucide-react";
import { MediaImage } from "./media-image";

/** Project cover image, or a neutral placeholder for projects that have no images yet. */
export function ProjectThumb({ src }: { src: string | null }) {
  if (src) return <MediaImage src={src} alt="" />;
  return (
    <div className="flex h-full w-full items-center justify-center bg-elevated/50 text-ink-muted" aria-hidden>
      <FolderKanban className="h-8 w-8" />
    </div>
  );
}
