"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clapperboard, FolderKanban, Image as ImageIcon, LayoutDashboard, Library, PanelLeftClose, PanelLeftOpen, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useUsage } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Tooltip } from "@/components/ui/tooltip";
import { Brand } from "./brand";

export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/image-studio", label: "Image Studio", icon: ImageIcon },
  { href: "/video-studio", label: "Video Studio", icon: Clapperboard },
  { href: "/media-library", label: "Media Library", icon: Library },
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex-1 space-y-1 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(`${href}/`);
        const link = (
          <Link
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            aria-label={collapsed ? label : undefined}
            className={cn(
              "relative flex h-10 items-center gap-3 rounded-md px-3 text-[14px] font-semibold transition-colors duration-fast",
              collapsed && "justify-center px-0",
              active ? "bg-elevated text-ink" : "text-ink-muted hover:bg-elevated/60 hover:text-ink",
            )}
          >
            {active && <span className="absolute -left-3 top-2 h-6 w-1 rounded-r-full bg-brand" aria-hidden />}
            <Icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-brand-soft")} aria-hidden />
            {!collapsed && label}
          </Link>
        );
        return collapsed ? (
          <Tooltip key={href} label={label} side="right" className="flex w-full">
            <span className="w-full">{link}</span>
          </Tooltip>
        ) : (
          <div key={href}>{link}</div>
        );
      })}
    </nav>
  );
}

function UsageHint() {
  const { data } = useUsage();
  if (!data) return null;
  const pct = Math.min(100, (data.images.used / Math.max(1, data.images.limit)) * 100);
  return (
    <div className="mx-3 mb-3 rounded-lg border border-line bg-card p-3">
      <p className="text-small font-semibold">Daily images</p>
      <p className="mb-2 text-caption text-ink-muted">
        {data.images.used} of {data.images.limit} used
      </p>
      <Progress value={pct} label="Daily image usage" />
    </div>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-sidebar transition-[width] duration-slow ease-out md:flex",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <div className={cn("flex h-16 items-center px-5", collapsed && "justify-center px-0")}>
        <Brand collapsed={collapsed} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col pt-3">
        <NavList collapsed={collapsed} />
        {!collapsed && <UsageHint />}
        <div className={cn("border-t border-line p-3", collapsed && "flex justify-center")}>
          <button
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-small font-semibold text-ink-muted transition-colors hover:bg-elevated hover:text-ink", collapsed && "px-2.5")}
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname();
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <motion.div className="absolute inset-0 bg-canvas/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-sidebar"
            initial={{ x: -288 }}
            animate={{ x: 0 }}
            exit={{ x: -288 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <div className="flex h-16 items-center justify-between px-5">
              <Brand />
              <button onClick={onClose} aria-label="Close navigation" className="rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col pt-3">
              <NavList onNavigate={onClose} />
              <UsageHint />
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
