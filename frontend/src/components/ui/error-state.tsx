import { AlertTriangle } from "lucide-react";
import { Button } from "./button";

export function ErrorState({ message, onRetry, compact }: { message?: string; onRetry?: () => void; compact?: boolean }) {
  return (
    <div role="alert" className={`flex flex-col items-center justify-center rounded-lg border border-line bg-card text-center ${compact ? "px-4 py-8" : "px-6 py-14"}`}>
      <AlertTriangle className="mb-3 h-7 w-7 text-danger" aria-hidden />
      <p className="text-body font-semibold">Something went wrong</p>
      <p className="mt-1 max-w-sm text-small text-ink-muted">{message ?? "We could not load this. Try again."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
