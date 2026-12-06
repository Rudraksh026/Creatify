import { api } from "@/lib/api";
import type { ActivityItem, AppNotification, DashboardStats, Project, Usage, User, UserPreferences } from "@/types";

export const accountService = {
  updateProfile: (v: { name?: string; preferences?: Partial<UserPreferences> }) => api.patch<{ user: User }>("/users/profile", v).then((r) => r.user),
  changePassword: (v: { currentPassword: string; newPassword: string; confirmPassword: string }) => api.patch<null>("/users/change-password", v),
  deleteAccount: () => api.delete<null>("/users/account", { confirmation: "DELETE" }),
  usage: () => api.get<Usage>("/users/usage"),
};

export const dashboardService = {
  stats: () => api.get<DashboardStats>("/dashboard/stats"),
  activity: () => api.get<{ recentProjects: Project[]; recentActivity: ActivityItem[] }>("/dashboard/activity"),
};

export const notificationsService = {
  list: () => api.get<{ items: AppNotification[]; unread: number }>("/notifications"),
  markRead: (id: string) => api.patch<unknown>(`/notifications/${id}/read`),
  markAllRead: () => api.post<null>("/notifications/read-all"),
};

export const searchService = {
  search: (q: string) => api.get<{ projects: { id: string; name: string }[]; media: { id: string; name: string; projectId: string }[] }>("/search", { q }),
};
