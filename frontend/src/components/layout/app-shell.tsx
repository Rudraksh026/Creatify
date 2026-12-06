"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createLocalStore, useLocalStore } from "@/lib/local-store";
import { cn } from "@/lib/utils";
import { Sidebar, MobileDrawer } from "./sidebar";
import { Topbar } from "./topbar";

// Remembered on this device only. Not sensitive.
export const sidebarStore = createLocalStore<boolean>("creatify-sidebar-collapsed", false);

export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useLocalStore(sidebarStore);
  const [drawer, setDrawer] = useState(false);

  // Tablet widths start collapsed unless the user already chose.
  useEffect(() => {
    if (window.localStorage.getItem("creatify-sidebar-collapsed") === null && window.innerWidth < 1024) {
      sidebarStore.set(true);
    }
  }, []);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-[70] rounded-md bg-brand-hover px-3 py-2 text-small font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => sidebarStore.set((c) => !c)} />
      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />
      <div className={cn("transition-[padding] duration-slow ease-out", collapsed ? "md:pl-[72px]" : "md:pl-64")}>
        <Topbar onMenu={() => setDrawer(true)} />
        <main id="main" className="mx-auto w-full max-w-[1360px] px-4 py-6 md:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
