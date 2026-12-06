"use client";

import { ArrowRight, Check, Clapperboard, FolderKanban, Image as ImageIcon, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActivityList } from "@/components/shared/activity-list";
import { ProjectStatusBadge } from "@/components/shared/badges";
import { MediaImage } from "@/components/shared/media-image";
import { ProjectThumb } from "@/components/shared/project-thumb";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DEMO_IMG } from "@/data/options";
import { CreateProjectDialog } from "@/features/projects/project-dialogs";
import { useDashboardActivity, useDashboardStats } from "@/hooks/queries";
import { useAuth } from "@/lib/auth-context";
import { cn, formatRelative } from "@/lib/utils";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardView() {
  const { user } = useAuth();
  const stats = useDashboardStats();
  const activity = useDashboardActivity();
  const [creating, setCreating] = useState(false);

  const s = stats.data;
  const steps = s
    ? [
        { label: "Create a project", done: s.checklist.createdProject, href: "/projects" },
        { label: "Upload a product photo", done: s.checklist.uploadedImage, href: "/image-studio" },
        { label: "Generate your first image", done: s.checklist.requestedImage, href: "/image-studio" },
        { label: "Make a video", done: s.checklist.requestedVideo, href: "/video-studio" },
      ]
    : [];
  const doneCount = steps.filter((x) => x.done).length;
  const recent = activity.data?.recentProjects.slice(0, 4) ?? [];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-small text-ink-muted">
            {greeting()}, {user?.name.split(" ")[0]}
          </p>
          <h1 className="mt-1 font-display text-display">What are we advertising today?</h1>
        </div>
        <Button size="lg" leftIcon={<Plus className="h-5 w-5" />} onClick={() => setCreating(true)}>
          Create New Project
        </Button>
      </section>

      {s && doneCount < steps.length && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3">Getting started</h2>
            <p className="text-small text-ink-muted">
              {doneCount} of {steps.length} done
            </p>
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((st) => (
              <li key={st.label}>
                <Link href={st.href} className={cn("flex items-center gap-3 rounded-md border p-3 text-small transition-colors", st.done ? "border-success/30 bg-success/5 text-ink-soft" : "border-line hover:bg-elevated/60")}>
                  <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border", st.done ? "border-success bg-success text-canvas" : "border-ink-muted text-transparent")}>
                    <Check className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <span className={cn("font-semibold", st.done && "line-through decoration-ink-muted")}>{st.label}</span>
                  {st.done && <span className="sr-only">(done)</span>}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {stats.isError ? (
        <ErrorState message={stats.error.message} onRetry={() => stats.refetch()} compact />
      ) : (
        <section aria-label="Your activity" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Projects" value={s?.projects ?? 0} note={s ? `${s.activeProjects} active` : undefined} icon={FolderKanban} loading={stats.isLoading} />
          <StatCard label="Images generated" value={s?.imagesGenerated ?? 0} note="Across all projects" icon={ImageIcon} loading={stats.isLoading} />
          <StatCard label="Videos generated" value={s?.videosGenerated ?? 0} note="Across all projects" icon={Clapperboard} loading={stats.isLoading} />
          <StatCard label="Images left today" value={s ? Math.max(0, s.usage.images.limit - s.usage.images.used) : 0} note={s ? `of ${s.usage.images.limit} per day` : undefined} icon={Sparkles} loading={stats.isLoading} />
        </section>
      )}

      <section aria-label="Quick actions" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link href="/image-studio" className="group flex items-center gap-5 rounded-lg border border-line bg-card p-5 transition-colors hover:border-brand/60">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-canvas">
            <MediaImage src={DEMO_IMG("gen-bottle-1")} alt="" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-h3">Image Studio</h2>
            <p className="mt-1 text-small text-ink-muted">Upload a product photo and create styled ad images in every format.</p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-small font-semibold text-brand-soft">
              Open Image Studio <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </div>
        </Link>
        <Link href="/video-studio" className="group flex items-center gap-5 rounded-lg border border-line bg-card p-5 transition-colors hover:border-brand/60">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-canvas">
            <MediaImage src={DEMO_IMG("gen-box-2")} alt="" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-h3">Video Studio</h2>
            <p className="mt-1 text-small text-ink-muted">Turn a product or ad image into a short commercial video.</p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-small font-semibold text-brand-soft">
              Open Video Studio <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </div>
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-projects">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-projects" className="text-h2">
              Recent projects
            </h2>
            <Link href="/projects" className="text-small font-semibold text-brand-soft hover:underline">
              View all
            </Link>
          </div>
          {activity.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-52" />
              ))}
            </div>
          ) : activity.isError ? (
            <ErrorState message={activity.error.message} onRetry={() => activity.refetch()} compact />
          ) : recent.length === 0 ? (
            <EmptyState icon={FolderKanban} title="Your first project starts here" description="Create a project to keep a product's photos and ads together." action={<Button onClick={() => setCreating(true)}>Create project</Button>} />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`} className="group block overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-ink-muted/50">
                    <div className="aspect-[16/10] overflow-hidden bg-canvas">
                      <ProjectThumb src={p.thumbnail} />
                    </div>
                    <div className="space-y-1.5 p-4">
                      <p className="truncate font-display text-h3 group-hover:text-brand-soft">{p.name}</p>
                      <div className="flex items-center justify-between gap-2">
                        <ProjectStatusBadge status={p.status} />
                        <span className="text-caption text-ink-muted">{formatRelative(p.updatedAt)}</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-activity">
          <Card>
            <CardHeader title="Recent activity" description="Your latest generations" />
            {activity.isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : !activity.data?.recentActivity.length ? (
              <p className="px-5 py-10 text-center text-small text-ink-muted">Generations will appear here.</p>
            ) : (
              <ActivityList items={activity.data.recentActivity.slice(0, 6)} />
            )}
          </Card>
        </section>
      </div>
      <CreateProjectDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
