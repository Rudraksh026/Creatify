import { api } from "@/lib/api";
import type { AiOptions, Analysis, Generation } from "@/types";

export interface SuggestInput {
  assetId: string;
  style?: string;
  audience?: string;
  objective?: string;
  outputType?: "image" | "video" | "both";
}

export const aiService = {
  options: () => api.get<AiOptions>("/ai/options"),
  analyze: (assetId: string) => api.post<{ analysis: Analysis }>("/ai/analyze", { assetId }).then((r) => r.analysis),
  saveAnalysis: (assetId: string, patch: Partial<Analysis>) => api.patch<{ analysis: Analysis }>(`/assets/${assetId}/analysis`, patch).then((r) => r.analysis),
  suggest: (v: SuggestInput) => api.post<{ suggestions: { prompt: string; rationale: string }[]; isDemo: boolean }>("/ai/creative", v),
  get: (id: string) => api.get<{ generation: Generation }>(`/ai/generations/${id}`).then((r) => r.generation),
  regenerate: (id: string, requestKey: string) => api.post<{ generation: Generation }>(`/ai/generations/${id}/regenerate`, { requestKey }).then((r) => r.generation),
};
