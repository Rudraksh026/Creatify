import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/layout/auth-gates";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
