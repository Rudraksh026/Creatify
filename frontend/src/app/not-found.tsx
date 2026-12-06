import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          icon={Compass}
          title="This page does not exist"
          description="The link may be broken, or the page may have moved."
          action={<ButtonLink href="/dashboard">Go to dashboard</ButtonLink>}
        />
      </div>
    </main>
  );
}
