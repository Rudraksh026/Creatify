export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className="h-1.5 w-full overflow-hidden rounded-full bg-elevated"
    >
      <div className="h-full rounded-full bg-brand transition-[width] duration-base ease-out" style={{ width: `${value}%` }} />
    </div>
  );
}
