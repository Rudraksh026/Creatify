"use client";

import { Bell, ChevronDown, FolderKanban, Image as ImageIcon, LogOut, Menu, Search, Settings, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Dropdown } from "@/components/ui/dropdown";
import { Popover } from "@/components/ui/popover";
import { useNotificationMutations, useNotifications, useProject, useSearch } from "@/hooks/queries";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuth } from "@/lib/auth-context";
import { cn, formatRelative } from "@/lib/utils";

const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/projects": "Projects",
  "/image-studio": "Image Studio",
  "/video-studio": "Video Studio",
  "/media-library": "Media Library",
  "/settings": "Settings",
};

function GlobalSearch() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const dq = useDebounce(q, 250).trim();
  const { data, isFetching } = useSearch(dq);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };
  const empty = !!dq && !isFetching && data && !data.projects.length && !data.media.length;

  return (
    <div className="relative w-full" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
      <input
        ref={input}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && q.trim()) go(`/projects?q=${encodeURIComponent(q.trim())}`);
          if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        type="search"
        aria-label="Search projects and media"
        placeholder="Search projects and media"
        className="h-10 w-full rounded-md border border-line bg-panel pl-9 pr-10 text-[14px] placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-caption text-ink-muted sm:block">/</kbd>
      {open && dq && (
        <div className="absolute left-0 right-0 z-40 mt-2 rounded-lg border border-line bg-elevated p-1.5 shadow-menu">
          {isFetching && !data && <p className="px-3 py-3 text-small text-ink-muted">Searching…</p>}
          {empty && <p className="px-3 py-3 text-small text-ink-muted">No matches for “{dq}”.</p>}
          {!!data?.projects.length && <p className="px-3 pb-1 pt-2 text-caption font-semibold text-ink-muted">Projects</p>}
          {data?.projects.map((p) => (
            <button key={p.id} onClick={() => go(`/projects/${p.id}`)} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-small hover:bg-card">
              <FolderKanban className="h-4 w-4 text-ink-muted" aria-hidden />
              <span className="truncate">{p.name}</span>
            </button>
          ))}
          {!!data?.media.length && <p className="px-3 pb-1 pt-2 text-caption font-semibold text-ink-muted">Media</p>}
          {data?.media.map((x) => (
            <button key={x.id} onClick={() => go(`/media-library?q=${encodeURIComponent(x.name)}`)} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-small hover:bg-card">
              <ImageIcon className="h-4 w-4 text-ink-muted" aria-hidden />
              <span className="truncate">{x.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { data } = useNotifications();
  const { markRead, markAllRead } = useNotificationMutations();
  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;
  return (
    <Popover
      label="Notifications"
      triggerClassName="relative flex h-10 w-10 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-elevated hover:text-ink"
      trigger={
        <>
          <Bell className="h-5 w-5" aria-hidden />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-hover px-1 text-[10px] font-bold">{unread > 9 ? "9+" : unread}</span>}
        </>
      }
    >
      {() => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-small font-semibold">Notifications</h2>
            <button className="text-small font-semibold text-brand-soft hover:underline disabled:text-ink-muted disabled:no-underline" disabled={!unread} onClick={() => markAllRead.mutate()}>
              Mark all as read
            </button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-small text-ink-muted">You are all caught up.</li>}
            {items.map((n) => (
              <li key={n.id}>
                <button onClick={() => !n.read && markRead.mutate(n.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-card">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} aria-hidden />
                  <span>
                    <span className="block text-small">{n.message}</span>
                    <span className="text-caption text-ink-muted">{formatRelative(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Popover>
  );
}

function ProfileMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <Dropdown
      label="Account menu"
      triggerClassName="flex items-center gap-2 rounded-md p-1 pr-2 transition-colors hover:bg-elevated"
      trigger={
        <>
          <Avatar name={user.name} />
          <ChevronDown className="hidden h-4 w-4 text-ink-muted sm:block" aria-hidden />
        </>
      }
      header={
        <div className="border-b border-line px-2.5 pb-2.5 pt-1.5">
          <p className="text-small font-semibold">{user.name}</p>
          <p className="text-caption text-ink-muted">{user.email}</p>
        </div>
      }
      items={[
        { label: "Profile", icon: User, href: "/settings" },
        { label: "Settings", icon: Settings, href: "/settings" },
        {
          label: "Sign out",
          icon: LogOut,
          danger: true,
          separatorBefore: true,
          onSelect: async () => {
            await logout();
            router.replace("/login");
          },
        },
      ]}
    />
  );
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
  const isDetail = path.startsWith("/projects/") && path !== "/projects";
  const { data: detail } = useProject(isDetail ? path.split("/")[2] : undefined);
  const title = isDetail ? detail?.name ?? "Project" : TITLES[path] ?? "Creatify";

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-3 px-4 md:px-6 lg:px-8">
        <button onClick={onMenu} aria-label="Open navigation" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-md text-ink-soft hover:bg-elevated md:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 shrink-0 md:w-56">
          {isDetail && (
            <nav aria-label="Breadcrumb" className="hidden text-caption text-ink-muted sm:block">
              <Link href="/projects" className="hover:text-ink">
                Projects
              </Link>
              <span aria-hidden> / </span>
            </nav>
          )}
          <p className="truncate font-display text-[1.0625rem] font-semibold leading-tight">{title}</p>
        </div>
        <div className="ml-auto hidden max-w-md flex-1 sm:block">
          <GlobalSearch />
        </div>
        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <Notifications />
          <ProfileMenu />
        </div>
      </div>
      <div className="px-4 pb-3 sm:hidden">
        <GlobalSearch />
      </div>
    </header>
  );
}
