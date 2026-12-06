import { cn } from "@/lib/utils";

const sizes = { sm: "h-7 w-7 text-caption", md: "h-9 w-9 text-small", lg: "h-16 w-16 text-h2" };

export function Avatar({ name, size = "md", className }: { name: string; size?: keyof typeof sizes; className?: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-brand-hover font-semibold text-ink", sizes[size], className)}
    >
      {initials || "U"}
    </span>
  );
}
