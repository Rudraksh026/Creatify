"use client";

import { AlertTriangle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          icon={AlertTriangle}
          title="Something went wrong"
          description="The page could not be shown. Try again, or go back to the dashboard."
          action={
            <div className="flex gap-2">
              <Button onClick={reset}>Try again</Button>
              <ButtonLink href="/dashboard" variant="secondary">
                Dashboard
              </ButtonLink>
            </div>
          }
        />
      </div>
    </main>
  );
}
