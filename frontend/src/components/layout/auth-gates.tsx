"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { BrandMark } from "@/components/layout/brand";
import { useAuth } from "@/lib/auth-context";

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Loading Creatify">
      <BrandMark className="h-12 w-12 animate-pulse" />
    </div>
  );
}

/** Only lets signed-in users through. Everyone else goes to sign in and returns here afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, signedOut } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (status === "anon") router.replace(signedOut ? "/login" : `/login?next=${encodeURIComponent(path)}`);
  }, [status, signedOut, router, path]);
  if (status !== "authed") return <Splash />;
  return <>{children}</>;
}

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

function GuestInner({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  useEffect(() => {
    if (status === "authed" && user) router.replace(next);
  }, [status, user, router, next]);
  if (status === "loading" || status === "authed") return <Splash />;
  return <>{children}</>;
}

/** Sign in and registration pages send already signed-in users to the app. */
export function GuestOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Splash />}>
      <GuestInner>{children}</GuestInner>
    </Suspense>
  );
}

export { safeNext };
