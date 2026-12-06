"use client";

import { AlertTriangle, Clapperboard, FolderPlus, Info, RefreshCw, Sparkles, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DemoBadge, GenerationStatusBadge } from "@/components/shared/badges";
import { LiveProgress } from "@/components/shared/live-progress";
import { MediaImage } from "@/components/shared/media-image";
import { downloadMedia } from "@/components/shared/media-preview-modal";
import { RealVideo } from "@/components/shared/real-video";
import { VideoPlayer } from "@/components/shared/video-player";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { VIDEO_STYLES } from "@/data/options";
import { AnalysisPanel } from "@/features/image-studio/analysis-panel";
import { useAiMutations, useAiOptions, useAssets, useGeneration, useGenerationMutations, useGenerations, useProjects, useUsage } from "@/hooks/queries";
import { cn, formatRelative } from "@/lib/utils";
import type { AspectRatio, MediaItem } from "@/types";

type SourceTab = "uploaded" | "image";

function Result({ item }: { item: MediaItem }) {
  const frame = item.aspect.replace(":", " / ");
  const maxW = item.aspect === "9:16" ? 340 : item.aspect === "1:1" ? 560 : 900;
  return (
    <div className="mx-auto" style={{ maxWidth: maxW }}>
      {item.mimeType.startsWith("video/") ? (
        <RealVideo src={item.url} poster={item.thumbnailUrl} aspect={frame} title={item.name} />
      ) : (
        <VideoPlayer poster={item.url} aspect={frame} duration={item.duration ?? 8} title={item.name} />
      )}
    </div>
  );
}

export function VideoStudioView() {
  const params = useSearchParams();
  const { toast } = useToast();
  const options = useAiOptions();
  const projectsQ = useProjects({ pageSize: 100, sort: "name" });
  const projects = useMemo(() => (projectsQ.data?.items ?? []).filter((p) => p.status !== "archived"), [projectsQ.data]);
  const usage = useUsage();
  const { createVideo, cancel } = useGenerationMutations();
  const { regenerate } = useAiMutations();

  const ratios = (options.data?.video.aspectRatios ?? ["16:9", "9:16", "1:1"]) as AspectRatio[];
  const durations = options.data?.video.durations ?? [5, 8, 10];

  const [projectId, setProjectId] = useState(params.get("project") ?? "");
  const [tab, setTab] = useState<SourceTab>("uploaded");
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [style, setStyle] = useState<string>(VIDEO_STYLES[0]);
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState<AspectRatio>("16:9");
  const [duration, setDuration] = useState<number>(8);
  const [motion, setMotion] = useState("Slow push in");
  const [keepCentred, setKeepCentred] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id);
  }, [projects, projectId]);
  // Keep the choices valid for the connected model.
  useEffect(() => {
    if (!ratios.includes(aspect)) setAspect(ratios[0]);
    if (!durations.includes(duration)) setDuration(durations.includes(8) ? 8 : durations[0]);
  }, [ratios, durations, aspect, duration]);

  const sources = useAssets({ projectId, kind: tab, pageSize: 100 }, !!projectId);
  const videos = useAssets({ projectId, kind: "video", pageSize: 24 }, !!projectId);
  const recent = useGenerations({ projectId, type: "video", pageSize: 6 }, !!projectId);
  const active = useGeneration(activeId);
  const gen = active.data;
  const source = sources.data?.items.find((a) => a.id === sourceId) ?? null;
  const left = usage.data ? Math.max(0, usage.data.videos.limit - usage.data.videos.used) : null;
  const running = gen && ["pending", "processing"].includes(gen.status);
  const blocker = !projectId ? "Choose a project." : !source ? "Pick an image to animate." : !prompt.trim() ? "Describe the video you want." : left === 0 ? "You have used today's video limit." : null;
  const demo = options.data?.demoMode;
  const shown = (gen?.status === "completed" ? gen.outputs[0] : undefined) ?? videos.data?.items.find((v) => v.id === viewId) ?? (!running && gen?.status !== "failed" ? videos.data?.items[0] : undefined);
  const maxW = aspect === "9:16" ? 340 : aspect === "1:1" ? 560 : 900;

  const submit = () => {
    if (blocker || !source) return;
    setError(null);
    setViewId(null);
    createVideo.mutate(
      { projectId, assetId: source.id, prompt: `${prompt.trim()} (${motion}${keepCentred ? ", product centred" : ""})`.slice(0, 1500), style, aspectRatio: aspect, duration, requestKey: crypto.randomUUID() },
      { onSuccess: (g) => setActiveId(g.id), onError: (e) => setError(e.message) },
    );
  };

  if (projectsQ.isSuccess && projects.length === 0) {
    return (
      <>
        <PageHeader title="Video Studio" />
        <EmptyState icon={FolderPlus} title="Create a project first" description="Videos are saved to a project, so start by creating one for your product." action={<ButtonLink href="/projects">Go to projects</ButtonLink>} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Video Studio" description="Turn a product or ad image into a short commercial video." />
      {demo && (
        <div className="mb-6 flex gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4 text-small text-ink-soft" role="note">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p>
            <span className="font-semibold text-ink">Demo mode.</span> The video is a simulated preview made from your own image, not a rendered video. Add an OpenRouter key on the server to create real videos.
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
        <Card className="space-y-6 p-5">
          <Select label="Project" value={projectId} onChange={(e) => { setProjectId(e.target.value); setSourceId(null); setActiveId(null); setViewId(null); }}>
            {projectsQ.isLoading && <option value="">Loading…</option>}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>

          <div>
            <p className="mb-1 text-small font-semibold text-ink-soft">Source image</p>
            <Tabs label="Source type" value={tab} onChange={(t) => { setTab(t); setSourceId(null); }} tabs={[{ id: "uploaded", label: "Uploaded" }, { id: "image", label: "Generated" }]} />
            {!sources.data?.items.length ? (
              <p className="mt-3 rounded-md border border-dashed border-line px-3 py-6 text-center text-small text-ink-muted">No {tab === "image" ? "generated images" : "uploaded photos"} in this project yet.</p>
            ) : (
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {sources.data.items.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => setSourceId(s.id)} aria-label={`Use ${s.name}`} aria-pressed={sourceId === s.id} className={cn("block aspect-square w-full overflow-hidden rounded-md border-2", sourceId === s.id ? "border-brand" : "border-transparent hover:border-line")}>
                      <MediaImage src={s.thumbnailUrl} alt="" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {source && <AnalysisPanel key={source.id} asset={source} style={style} outputType="video" onPrompt={setPrompt} />}

          <Select label="Video style" value={style} onChange={(e) => setStyle(e.target.value)}>
            {VIDEO_STYLES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <Textarea label="Video prompt" placeholder="Describe the motion, camera, and mood" maxLength={1400} value={prompt} onChange={(e) => setPrompt(e.target.value)} hint="Tip: describe the camera move and lighting in a full sentence." />

          <div className="space-y-3">
            <p className="text-small font-semibold text-ink-soft">Aspect ratio</p>
            <Segmented label="Aspect ratio" value={aspect} onChange={setAspect} options={ratios.map((r) => ({ value: r, label: r }))} />
            <p className="pt-1 text-small font-semibold text-ink-soft">Duration</p>
            <Segmented label="Duration" value={String(duration)} onChange={(v) => setDuration(Number(v))} options={durations.map((d) => ({ value: String(d), label: `${d} s` }))} />
          </div>

          <div className="rounded-lg border border-line bg-panel p-4">
            <h2 className="mb-2 text-small font-semibold">Video settings</h2>
            <Select label="Camera motion" value={motion} onChange={(e) => setMotion(e.target.value)}>
              {["Slow push in", "Orbit", "Pan left", "Static"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
            <Switch label="Keep product centred" checked={keepCentred} onChange={setKeepCentred} />
          </div>

          <div className="space-y-2 border-t border-line pt-4">
            {error && (
              <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
                {error}
              </p>
            )}
            <Button size="lg" className="w-full" disabled={!!blocker || !!running} loading={createVideo.isPending} leftIcon={<Sparkles className="h-4 w-4" />} onClick={submit}>
              Generate video
            </Button>
            <p className="text-center text-caption text-ink-muted" aria-live="polite">
              {blocker ?? (usage.data ? `${left} of ${usage.data.videos.limit} videos left today. Videos can take several minutes.` : "Ready")}
            </p>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-card p-4">
            {running && gen ? (
              <div className="mx-auto min-h-[300px] max-w-xl">
                <LiveProgress generation={gen} cancelling={cancel.isPending} onCancel={() => cancel.mutate(gen.id, { onSuccess: () => toast({ title: "Request cancelled", tone: "info" }) })} />
              </div>
            ) : gen?.status === "failed" ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-center" role="alert">
                <AlertTriangle className="h-8 w-8 text-danger" aria-hidden />
                <h2 className="text-h3">This did not work</h2>
                <p className="max-w-sm text-small text-ink-muted">{gen.errorMessage}</p>
                <Button leftIcon={<RefreshCw className="h-4 w-4" />} loading={regenerate.isPending} onClick={() => regenerate.mutate({ id: gen.id }, { onSuccess: (g) => setActiveId(g.id), onError: (e) => setError(e.message) })}>
                  Try again
                </Button>
              </div>
            ) : shown ? (
              <Result item={shown} />
            ) : source ? (
              <div className="mx-auto" style={{ maxWidth: maxW }}>
                <div className="overflow-hidden rounded-lg border border-line" style={{ aspectRatio: aspect.replace(":", " / ") }}>
                  <MediaImage src={source.url} alt="Selected source image" />
                </div>
                <p className="mt-2 text-center text-caption text-ink-muted">Source image. Your video will appear here.</p>
              </div>
            ) : (
              <div className="min-h-[320px]">
                <EmptyState icon={Clapperboard} title="Pick an image to animate" description="Choose a source image, describe the motion, and generate." />
              </div>
            )}
          </div>

          {shown && !running && (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-h3">{shown.name}</h2>
                  {shown.isDemo && <DemoBadge />}
                </div>
                <p className="mt-0.5 text-small text-ink-muted">
                  {shown.style} · {shown.duration ?? 8} s · {shown.aspect} · saved to the project
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => downloadMedia(shown, toast)}>
                Download
              </Button>
            </Card>
          )}

          {!!videos.data?.items.length && (
            <section aria-labelledby="gen-videos">
              <h2 id="gen-videos" className="mb-2 text-h3">
                Videos in this project
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {videos.data.items.map((g) => (
                  <li key={g.id}>
                    <button onClick={() => { setViewId(g.id); setActiveId(null); }} aria-pressed={shown?.id === g.id} className={cn("block w-full overflow-hidden rounded-md border-2 text-left", shown?.id === g.id ? "border-brand" : "border-line hover:border-ink-muted/50")}>
                      <span className="block aspect-video overflow-hidden bg-canvas">
                        <MediaImage src={g.thumbnailUrl} alt="" />
                      </span>
                      <span className="block truncate px-2 py-1.5 text-caption">{g.style ?? g.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!recent.data?.items.length && (
            <Card>
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-h3">Recent requests</h2>
              </div>
              <ul className="divide-y divide-line">
                {recent.data.items.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                    <button onClick={() => { setActiveId(g.id); setViewId(null); }} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-small font-semibold">{g.prompt}</span>
                      <span className="block text-caption text-ink-muted">
                        {g.label} · {formatRelative(g.createdAt)}
                      </span>
                    </button>
                    <GenerationStatusBadge status={g.status} />
                    {g.status === "pending" && (
                      <Button size="sm" variant="ghost" aria-label="Cancel request" onClick={() => cancel.mutate(g.id, { onSuccess: () => toast({ title: "Request cancelled", tone: "info" }), onError: (e) => toast({ title: "Could not cancel", description: e.message, tone: "error" }) })}>
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
