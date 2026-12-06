"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { accountService, dashboardService, notificationsService, searchService } from "@/services/account";
import { aiService } from "@/services/ai";
import { assetsService, type AssetListParams } from "@/services/assets";
import { generationsService } from "@/services/generations";
import { projectsService, type ProjectListParams } from "@/services/projects";

/** Queries only run once a user is signed in. */
const useEnabled = () => useAuth().status === "authed";

export const useProjects = (p: ProjectListParams = {}) => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["projects", p], queryFn: () => projectsService.list(p), enabled, placeholderData: keepPreviousData });
};
export const useProject = (id: string | undefined) => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["project", id], queryFn: () => projectsService.get(id as string), enabled: enabled && !!id, retry: false });
};
export const useProjectActivity = (id: string) => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["project-activity", id], queryFn: () => projectsService.activity(id), enabled });
};
export const useAssets = (p: AssetListParams = {}, enabledExtra = true) => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["assets", p], queryFn: () => assetsService.list(p), enabled: enabled && enabledExtra, placeholderData: keepPreviousData });
};
export const useGenerations = (q: Parameters<typeof generationsService.list>[0] = {}, enabledExtra = true) => {
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["generations", q],
    queryFn: () => generationsService.list(q),
    enabled: enabled && enabledExtra,
    // Keep checking while something is waiting, so status changes appear without a refresh.
    refetchInterval: (query) => (query.state.data?.items.some((g) => g.status === "pending" || g.status === "processing") ? 5000 : false),
  });
};
export const useDashboardStats = () => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["dashboard", "stats"], queryFn: dashboardService.stats, enabled });
};
export const useDashboardActivity = () => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["dashboard", "activity"], queryFn: dashboardService.activity, enabled });
};
export const useUsage = () => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["usage"], queryFn: accountService.usage, enabled });
};
export const useNotifications = () => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["notifications"], queryFn: notificationsService.list, enabled, refetchInterval: 30_000 });
};
export const useSearch = (q: string) => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["search", q], queryFn: () => searchService.search(q), enabled: enabled && q.length > 0 });
};

/** After any change, refresh everything that could show it. The lists are small, so this stays simple. */
function useInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all(["projects", "project", "assets", "generations", "dashboard", "usage", "project-activity", "search"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function useProjectMutations() {
  const invalidate = useInvalidate();
  const opts = { onSuccess: invalidate };
  return {
    create: useMutation({ mutationFn: projectsService.create, ...opts }),
    update: useMutation({ mutationFn: ({ id, ...v }: { id: string } & Parameters<typeof projectsService.update>[1]) => projectsService.update(id, v), ...opts }),
    remove: useMutation({ mutationFn: projectsService.remove, ...opts }),
  };
}

export function useAssetMutations() {
  const invalidate = useInvalidate();
  const opts = { onSuccess: invalidate };
  return {
    upload: useMutation({ mutationFn: ({ projectId, files }: { projectId: string; files: File[] }) => assetsService.upload(projectId, files), ...opts }),
    remove: useMutation({ mutationFn: assetsService.remove, ...opts }),
    removeMany: useMutation({ mutationFn: assetsService.removeMany, ...opts }),
  };
}

export function useGenerationMutations() {
  const invalidate = useInvalidate();
  const opts = { onSuccess: invalidate };
  return {
    createImage: useMutation({ mutationFn: generationsService.createImage, ...opts }),
    createVideo: useMutation({ mutationFn: generationsService.createVideo, ...opts }),
    cancel: useMutation({ mutationFn: generationsService.cancel, ...opts }),
  };
}

export function useNotificationMutations() {
  const qc = useQueryClient();
  const opts = { onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) };
  return {
    markRead: useMutation({ mutationFn: notificationsService.markRead, ...opts }),
    markAllRead: useMutation({ mutationFn: notificationsService.markAllRead, ...opts }),
  };
}

export function useAccountMutations() {
  const { setUser } = useAuth();
  const qc = useQueryClient();
  return {
    updateProfile: useMutation({
      mutationFn: accountService.updateProfile,
      onSuccess: (user) => {
        setUser(user);
        qc.invalidateQueries({ queryKey: ["usage"] });
      },
    }),
    changePassword: useMutation({ mutationFn: accountService.changePassword }),
    deleteAccount: useMutation({ mutationFn: accountService.deleteAccount }),
  };
}

export const useAiOptions = () => {
  const enabled = useEnabled();
  return useQuery({ queryKey: ["ai-options"], queryFn: aiService.options, enabled, staleTime: 5 * 60_000 });
};

/** Follows one generation until it finishes, then refreshes everything its results change. */
export function useGeneration(id: string | null) {
  const enabled = useEnabled();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["generation", id],
    queryFn: () => aiService.get(id as string),
    enabled: enabled && !!id,
    refetchInterval: (q) => (q.state.data && ["pending", "processing"].includes(q.state.data.status) ? 2500 : false),
  });
  const status = query.data?.status;
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (last.current && ["pending", "processing"].includes(last.current) && status && !["pending", "processing"].includes(status)) {
      ["projects", "project", "assets", "generations", "dashboard", "usage", "notifications", "project-activity"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    }
    last.current = status;
  }, [status, qc]);
  return query;
}

export function useAiMutations() {
  const qc = useQueryClient();
  const refresh = () => Promise.all(["assets", "usage"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
  return {
    analyze: useMutation({ mutationFn: aiService.analyze, onSuccess: refresh }),
    saveAnalysis: useMutation({ mutationFn: ({ assetId, patch }: { assetId: string; patch: Parameters<typeof aiService.saveAnalysis>[1] }) => aiService.saveAnalysis(assetId, patch), onSuccess: refresh }),
    suggest: useMutation({ mutationFn: aiService.suggest, onSuccess: refresh }),
    regenerate: useMutation({
      mutationFn: ({ id }: { id: string }) => aiService.regenerate(id, crypto.randomUUID()),
      onSuccess: () => Promise.all(["generations", "usage", "dashboard", "project-activity"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
    }),
  };
}
