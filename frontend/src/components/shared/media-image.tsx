import { cn } from "@/lib/utils";

/** Plain img wrapper so demo SVGs and local object URLs both work. */
export function MediaImage({ src, alt, className, aspect, eager }: { src: string; alt: string; className?: string; aspect?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={aspect ? { aspectRatio: aspect } : undefined}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
