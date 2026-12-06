import { api } from "@/lib/api";
import type { MediaItem, MediaKind, Paged } from "@/types";

export interface AssetListParams {
  page?: number;
  pageSize?: number;
  projectId?: string;
  kind?: MediaKind | "all";
  search?: string;
  sort?: "newest" | "oldest" | "name";
}
export type AssetPage = Paged<MediaItem> & { tabCounts: { all: number; uploaded: number; image: number; video: number } };

const CATEGORY: Record<MediaKind, string> = { uploaded: "uploaded", image: "generated-image", video: "generated-video" };

export const assetsService = {
  list: ({ kind, ...rest }: AssetListParams = {}) => api.get<AssetPage>("/assets", { ...rest, category: kind && kind !== "all" ? CATEGORY[kind] : undefined }),
  upload: (projectId: string, files: File[]) => {
    const form = new FormData();
    form.append("projectId", projectId);
    files.forEach((f) => form.append("files", f));
    return api.upload<{ items: MediaItem[] }>("/assets/upload", form).then((r) => r.items);
  },
  remove: (id: string) => api.delete<null>(`/assets/${id}`),
  removeMany: (ids: string[]) => api.post<{ deleted: number }>("/assets/delete", { ids }),
};
