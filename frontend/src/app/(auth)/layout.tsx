import { GuestOnly } from "@/components/layout/auth-gates";
import { AuthShell } from "@/features/auth/auth-shell";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuestOnly>
      <AuthShell>{children}</AuthShell>
    </GuestOnly>
  );
}
