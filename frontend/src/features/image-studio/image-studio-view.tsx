"use client";

import { AlertTriangle, FolderPlus, ImageIcon, Info, RefreshCw, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { AspectStage } from "@/components/shared/aspect-stage";
import { DemoBadge, GenerationStatusBadge } from "@/components/shared/badges";
import { FileUpload } from "@/components/shared/file-upload";
import { LiveProgress } from "@/components/shared/live-progress";
import { MediaImage } from "@/components/shared/media-image";
import { MediaPreviewModal, downloadMedia } from "@/components/shared/media-preview-modal";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { ASPECTS, IMAGE_STYLES } from "@/data/options";
import { useAiMutations, useAiOptions, useAssetMutations, useAssets, useGeneration, useGenerationMutations, useGenerations, useProjects, useUsage } from "@/hooks/queries";
import { useAuth } from "@/lib/auth-context";
import { cn, formatBytes, formatRelative } from "@/lib/utils";
import type { AspectRatio } from "@/types";
import { AnalysisPanel } from "./analysis-panel";

const HINT: Record<AspectRatio, string> = { "1:1": "Square", "4:5": "Feed", "9:16": "Story", "16:9": "Wide" };

export function ImageStudioView() {
  const params = useSearchParams();
  const { toast } = useToast();
  const { user } = useAuth();
  const options = useAiOptions();
  const projectsQ = useProjects({ pageSize: 100, sort: "name" });
  const projects = useMemo(() => (projectsQ.data?.items ?? []).filter((p) => p.status !== "archived"), [projectsQ.data]);
  const usage = useUsage();
  const { upload } = useAssetMutations();
  const { createImage, cancel } = useGenerationMutations();
  const { regenerate } = useAiMutations();

  const [projectId, setProjectId] = useState(params.get("project") ?? "");
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<string>(user?.preferences.defaultStyle ?? "Modern Commercial");
  const [aspect, setAspect] = useState<AspectRatio>(user?.preferences.defaultAspect ?? "1:1");
  const [outputs, setOutputs] = useState<"1" | "2" | "3" | "4">("2");
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const uploads = useAssets({ projectId, kind: "uploaded", pageSize: 100 }, !!projectId);
  const recent = useGenerations({ projectId, type: "image", pageSize: 6 }, !!projectId);
  const active = useGeneration(activeId);
  const gen = active.data;
  const source = uploads.data?.items.find((a) => a.id === sourceId) ?? null;
  const project = projects.find((p) => p.id === projectId);
  const left = usage.data ? Math.max(0, usage.data.images.limit - usage.data.images.used) : null;
  const running = gen && ["pending", "processing"].includes(gen.status);
  const blocker = !project ? "Choose a project." : !source ? "Add a product image." : !prompt.trim() ? "Describe the ad you want." : left === 0 ? "You have used today's image limit." : null;
  const results = gen?.status === "completed" ? gen.outputs : [];
  const demo = options.data?.demoMode;

  const starters = useMemo(() => [`Clean ${style.toLowerCase()} shot of the product centred with a soft shadow`, `${style} scene with natural light and a simple backdrop`, `Close-up of the packaging with ${style.toLowerCase()} styling`], [style]);

  const submit = () => {
    if (blocker || !source) return;
    setError(null);
    createImage.mutate(
      { projectId, assetId: source.id, prompt: prompt.trim(), style, aspectRatio: aspect, outputs: Number(outputs), requestKey: crypto.randomUUID() },
      { onSuccess: (g) => setActiveId(g.id), onError: (e) => setError(e.message) },
    );
  };

  const onFile = (file: File) => {
    setError(null);
    upload.mutate(
      { projectId, files: [file] },
      { onSuccess: (items) => { setSourceId(items[0].id); toast({ title: "Image uploaded", description: items[0].name }); }, onError: (e) => setError(e.message) },
    );
  };

  if (projectsQ.isSuccess && projects.length === 0) {
    return (
      <>
        <PageHeader title="Image Studio" />
        <EmptyState icon={FolderPlus} title="Create a project first" description="Images are saved to a project, so start by creating one for your product." action={<ButtonLink href="/projects">Go to projects</ButtonLink>} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Image Studio" description="Turn a product photo into styled advertising images." />
      {demo && (
        <div className="mb-6 flex gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4 text-small text-ink-soft" role="note">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p>
            <span className="font-semibold text-ink">Demo mode.</span> Results are placeholders made from your own photo, not AI output. Add an OpenRouter key on the server to use real AI.
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <Card className="space-y-6 p-5">
          <Select label="Project" value={projectId} onChange={(e) => { setProjectId(e.target.value); setSourceId(null); setActiveId(null); }}>
            {projectsQ.isLoading && <option value="">Loading…</option>}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>

          <div className="space-y-3">
            <p className="text-small font-semibold text-ink-soft">Product image</p>
            {upload.isPending ? (
              <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-small text-ink-muted" role="status">
                Uploading…
              </div>
            ) : (
              <FileUpload compact previewUrl={source?.url} previewName={source?.name} previewMeta={source ? formatBytes(source.sizeBytes) : undefined} onRemove={() => setSourceId(null)} onFile={onFile} />
            )}
            {!source && !!uploads.data?.items.length && (
              <div>
                <p className="mb-2 text-caption text-ink-muted">Or use a photo already in this project</p>
                <div className="flex flex-wrap gap-2">
                  {uploads.data.items.slice(0, 5).map((u) => (
                    <button key={u.id} onClick={() => setSourceId(u.id)} aria-label={`Use ${u.name}`} className="h-16 w-16 overflow-hidden rounded-md border border-line hover:border-brand">
                      <MediaImage src={u.thumbnailUrl} alt="" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {source && <AnalysisPanel key={source.id} asset={source} style={style} outputType="image" onStyle={setStyle} onPrompt={setPrompt} />}

          <fieldset>
            <legend className="mb-2 text-small font-semibold text-ink-soft">Style</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Style">
              {IMAGE_STYLES.map((s) => (
                <button key={s.name} type="button" role="radio" aria-checked={style === s.name} onClick={() => setStyle(s.name)} className={cn("rounded-md border p-2.5 text-left transition-colors duration-fast", style === s.name ? "border-brand bg-brand/10" : "border-line hover:bg-elevated/60")}>
                  <span className="block text-small font-semibold">{s.name}</span>
                  <span className="block text-caption text-ink-muted">{s.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <Textarea label="Prompt" placeholder="Describe the scene, mood, and background for your ad" maxLength={1500} value={prompt} onChange={(e) => setPrompt(e.target.value)} hint="Tip: describe the scene, lighting, and mood. Your product is kept as it looks in your photo." />
            <div>
              <p className="mb-1.5 text-caption text-ink-muted">Starter prompts (templates)</p>
              <div className="flex flex-wrap gap-1.5">
                {starters.map((s) => (
                  <button key={s} onClick={() => setPrompt(s)} className="rounded-full border border-line px-2.5 py-1 text-left text-caption text-ink-soft hover:border-brand-soft hover:text-ink">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-small font-semibold text-ink-soft">Aspect ratio</p>
            <Segmented label="Aspect ratio" value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ value: a.value, label: a.value, hint: HINT[a.value] }))} />
            <p className="pt-1 text-small font-semibold text-ink-soft">Variations</p>
            <Segmented label="Number of variations" value={outputs} onChange={setOutputs} options={(["1", "2", "3", "4"] as const).map((v) => ({ value: v, label: v }))} />
          </div>

          <div className="space-y-2 border-t border-line pt-4">
            {error && (
              <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
                {error}
              </p>
            )}
            <Button size="lg" className="w-full" disabled={!!blocker || !!running} loading={createImage.isPending} leftIcon={<Sparkles className="h-4 w-4" />} onClick={submit}>
              Generate images
            </Button>
            <p className="text-center text-caption text-ink-muted" aria-live="polite">
              {blocker ?? (usage.data ? `${left} of ${usage.data.images.limit} images left today` : "Ready")}
            </p>
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <AspectStage aspect={gen ? gen.settings.aspectRatio : aspect}>
            {running && gen ? (
              <div className="absolute inset-0 overflow-y-auto">
                <LiveProgress generation={gen} cancelling={cancel.isPending} onCancel={() => cancel.mutate(gen.id, { onSuccess: () => toast({ title: "Request cancelled", tone: "info" }) })} />
              </div>
            ) : gen?.status === "failed" ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center" role="alert">
                <AlertTriangle className="h-8 w-8 text-danger" aria-hidden />
                <h2 className="text-h3">This did not work</h2>
                <p className="max-w-xs text-small text-ink-muted">{gen.errorMessage}</p>
                <Button leftIcon={<RefreshCw className="h-4 w-4" />} loading={regenerate.isPending} onClick={() => regenerate.mutate({ id: gen.id }, { onSuccess: (g) => setActiveId(g.id), onError: (e) => setError(e.message) })}>
                  Try again
                </Button>
              </div>
            ) : results[0] ? (
              <button className="block h-full w-full" onClick={() => setPreview(0)} aria-label="Open large preview">
                <MediaImage src={results[0].url} alt={results[0].prompt ?? "Generated image"} />
              </button>
            ) : source ? (
              <MediaImage src={source.url} alt="Your uploaded product photo" className="object-contain" />
            ) : (
              <div className="flex h-full items-center justify-center p-6">
                <EmptyState icon={ImageIcon} title="Upload a product photo to begin" description="Your results will appear here." />
              </div>
            )}
          </AspectStage>

          {results.length > 0 && (
            <Card className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-h3">Results</h2>
                  {results.some((r) => r.isDemo) && <DemoBadge />}
                </div>
                <p className="text-caption text-ink-muted">Saved to {project?.name} automatically</p>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {results.map((r, i) => (
                  <li key={r.id}>
                    <button onClick={() => setPreview(i)} aria-label={`Open result ${i + 1}`} className="block aspect-square w-full overflow-hidden rounded-md border border-line hover:border-brand">
                      <MediaImage src={r.thumbnailUrl} alt={`Result ${i + 1}`} />
                    </button>
                    <Button size="sm" variant="ghost" className="mt-1 w-full" onClick={() => downloadMedia(r, toast)}>
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="text-caption text-ink-muted">Check logos, labels, and packaging in every result before you use it.</p>
            </Card>
          )}

          {!!recent.data?.items.length && (
            <Card>
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-h3">Recent requests</h2>
              </div>
              <ul className="divide-y divide-line">
                {recent.data.items.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                    <button onClick={() => setActiveId(g.id)} className="min-w-0 flex-1 text-left">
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
              <p className="border-t border-line px-4 py-2.5 text-caption text-ink-muted">
                All results are in the{" "}
                <Link href="/media-library" className="font-semibold text-brand-soft hover:underline">
                  Media Library
                </Link>
                .
              </p>
            </Card>
          )}
        </div>
      </div>
      <MediaPreviewModal items={results} index={preview} onIndex={setPreview} />
    </>
  );
}
