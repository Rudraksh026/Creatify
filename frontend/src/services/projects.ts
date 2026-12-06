import { api } from "@/lib/api";
import type { ActivityItem, Paged, Project, ProjectStatus } from "@/types";

export interface ProjectListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ProjectStatus | "all";
  sort?: "updated" | "name" | "created";
}

export const projectsService = {
  list: (p: ProjectListParams = {}) => api.get<Paged<Project>>("/projects", { ...p, status: p.status === "all" ? undefined : p.status }),
  get: (id: string) => api.get<{ project: Project }>(`/projects/${id}`).then((r) => r.project),
  create: (v: { name: string; description?: string; productName?: string }) => api.post<{ project: Project }>("/projects", v).then((r) => r.project),
  update: (id: string, v: Partial<Pick<Project, "name" | "description" | "productName" | "status">>) => api.patch<{ project: Project }>(`/projects/${id}`, v).then((r) => r.project),
  remove: (id: string) => api.delete<{ assets: number }>(`/projects/${id}`),
  activity: (id: string) => api.get<{ items: ActivityItem[] }>(`/projects/${id}/activity`).then((r) => r.items),
};
