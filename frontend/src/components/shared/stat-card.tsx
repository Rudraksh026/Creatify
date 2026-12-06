import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({ label, value, note, icon: Icon, loading }: { label: string; value: string | number; note?: string; icon: LucideIcon; loading?: boolean }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-small font-semibold text-ink-muted">{label}</p>
        <Icon className="h-[18px] w-[18px] text-brand-soft" aria-hidden />
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-20" />
      ) : (
        <p className="mt-2 font-display text-[2rem] font-semibold leading-none tracking-tight">{value}</p>
      )}
      {note && <p className="mt-2 text-caption text-ink-muted">{note}</p>}
    </Card>
  );
}
