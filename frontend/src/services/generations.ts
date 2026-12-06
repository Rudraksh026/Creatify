import { api } from "@/lib/api";
import type { AspectRatio, Generation, Paged } from "@/types";

export interface ImageRequest {
  projectId: string;
  assetId: string;
  prompt: string;
  style: string;
  aspectRatio: AspectRatio;
  outputs: number;
  requestKey: string;
}
export interface VideoRequest {
  projectId: string;
  assetId: string;
  prompt: string;
  style: string;
  aspectRatio: AspectRatio;
  duration: number;
  requestKey: string;
}

export const generationsService = {
  createImage: (v: ImageRequest) => api.post<{ generation: Generation }>("/ai/images", v).then((r) => r.generation),
  createVideo: (v: VideoRequest) => api.post<{ generation: Generation }>("/ai/videos", v).then((r) => r.generation),
  list: (q: { status?: string; type?: "image" | "video"; projectId?: string; page?: number; pageSize?: number } = {}) => api.get<Paged<Generation>>("/ai/generations", q),
  cancel: (id: string) => api.post<{ generation: Generation }>(`/ai/generations/${id}/cancel`).then((r) => r.generation),
};
