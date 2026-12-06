"use client";

import { Lightbulb, ScanSearch } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useAiMutations } from "@/hooks/queries";
import type { MediaItem } from "@/types";

interface Props {
  asset: MediaItem;
  style: string;
  outputType: "image" | "video";
  onStyle?: (s: string) => void;
  onPrompt: (p: string) => void;
}

/** Lets the user check what the AI sees in the product photo and ask for prompt ideas. Everything stays editable. */
export function AnalysisPanel({ asset, style, outputType, onStyle, onPrompt }: Props) {
  const { toast } = useToast();
  const { analyze, saveAnalysis, suggest } = useAiMutations();
  const analysis = asset.analysis;
  const [draft, setDraft] = useState<string | null>(null);
  const [audience, setAudience] = useState("");
  const [objective, setObjective] = useState("");
  const [error, setError] = useState<string | null>(null);
  const description = draft ?? analysis?.description ?? "";
  const dirty = draft !== null && draft !== analysis?.description;

  const fail = (e: Error) => setError(e.message);

  return (
    <section className="space-y-4 rounded-lg border border-line bg-panel p-4" aria-label="Product analysis and prompt ideas">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-small font-semibold">
          <ScanSearch className="h-4 w-4 text-brand-soft" aria-hidden /> Product analysis
        </h3>
        <Button size="sm" variant="secondary" loading={analyze.isPending} onClick={() => { setError(null); setDraft(null); analyze.mutate(asset.id, { onError: fail }); }}>
          {analysis ? "Analyse again" : "Analyse product"}
        </Button>
      </div>

      {analysis ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{analysis.category}</Badge>
            {analysis.isDemo && <Badge tone="outline" className="border-warning/50 text-warning">Demo analysis</Badge>}
            {analysis.editedByUser && <Badge tone="neutral">Edited by you</Badge>}
          </div>
          <Textarea label="What the AI sees (you can edit this)" value={description} maxLength={400} onChange={(e) => setDraft(e.target.value)} className="min-h-[72px]" />
          {dirty && (
            <Button size="sm" loading={saveAnalysis.isPending} onClick={() => saveAnalysis.mutate({ assetId: asset.id, patch: { description } }, { onSuccess: () => { setDraft(null); toast({ title: "Analysis saved" }); }, onError: fail })}>
              Save edit
            </Button>
          )}
          {analysis.colors.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Dominant colours">
              {analysis.colors.map((c) => (
                <span key={c} className="flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-caption text-ink-soft">
                  <span className="h-3 w-3 rounded-full border border-line" style={{ background: c }} aria-hidden />
                  {c}
                </span>
              ))}
            </div>
          )}
          {analysis.characteristics && <p className="text-caption text-ink-muted">{analysis.characteristics}</p>}
          {analysis.suggestedStyles.length > 0 && (
            <div>
              <p className="mb-1.5 text-caption text-ink-muted">Suggested styles</p>
              <div className="flex flex-wrap gap-1.5">
                {analysis.suggestedStyles.map((s) => (
                  onStyle ? (
                    <button key={s} onClick={() => onStyle(s)} aria-pressed={style === s} className={`rounded-full border px-2.5 py-1 text-caption ${style === s ? "border-brand bg-brand/10 text-ink" : "border-line text-ink-soft hover:border-brand-soft"}`}>
                      {s}
                    </button>
                  ) : (
                    <span key={s} className="rounded-full border border-line px-2.5 py-1 text-caption text-ink-soft">
                      {s}
                    </span>
                  )
                ))}
              </div>
            </div>
          )}
          <p className="text-caption text-ink-muted">AI descriptions can be wrong. Check them before you rely on them.</p>
        </div>
      ) : (
        <p className="text-small text-ink-muted">Let the AI describe your product so it can suggest styles and prompts. This is optional.</p>
      )}

      <div className="space-y-3 border-t border-line pt-4">
        <h3 className="flex items-center gap-2 text-small font-semibold">
          <Lightbulb className="h-4 w-4 text-brand-soft" aria-hidden /> Prompt ideas
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Audience" placeholder="Optional, e.g. busy parents" value={audience} onChange={(e) => setAudience(e.target.value)} maxLength={120} />
          <Input label="Campaign goal" placeholder="Optional, e.g. festive sale" value={objective} onChange={(e) => setObjective(e.target.value)} maxLength={200} />
        </div>
        <Button size="sm" variant="secondary" loading={suggest.isPending} onClick={() => { setError(null); suggest.mutate({ assetId: asset.id, style, audience: audience || undefined, objective: objective || undefined, outputType }, { onError: fail }); }}>
          Suggest prompts
        </Button>
        {suggest.data && (
          <ul className="space-y-2">
            {suggest.data.suggestions.map((s) => (
              <li key={s.prompt}>
                <button onClick={() => onPrompt(s.prompt)} className="w-full rounded-md border border-line p-3 text-left hover:border-brand-soft">
                  <span className="block text-small">{s.prompt}</span>
                  {s.rationale && <span className="mt-1 block text-caption text-ink-muted">{s.rationale}</span>}
                </button>
              </li>
            ))}
            <li className="text-caption text-ink-muted">Pick one to copy it into the prompt box, then edit it as you like.{suggest.data.isDemo ? " These are demo suggestions." : ""}</li>
          </ul>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
