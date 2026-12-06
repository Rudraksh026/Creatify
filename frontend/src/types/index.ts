export type ProjectStatus = "draft" | "active" | "completed" | "archived";
export type MediaKind = "uploaded" | "image" | "video";
export type GenerationStatus = "pending" | "processing" | "completed" | "failed" | "cancelled";
export type AspectRatio = "1:1" | "4:5" | "9:16" | "16:9";

export interface UserPreferences {
  defaultStyle: string;
  defaultAspect: AspectRatio;
  notifyComplete: boolean;
  notifyFailure: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  preferences: UserPreferences;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  productName: string;
  status: ProjectStatus;
  thumbnail: string | null;
  assetCount: number;
  imageCount: number;
  videoCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Analysis {
  category: string;
  description: string;
  colors: string[];
  characteristics: string;
  suggestedStyles: string[];
  editedByUser?: boolean;
  isDemo?: boolean;
}

export interface AiOptions {
  providerConnected: boolean;
  demoMode: boolean;
  providers: Record<"image" | "video" | "analysis", { name: string; model?: string; isMock: boolean }>;
  note: string;
  video: { aspectRatios: AspectRatio[]; durations: number[]; styles: string[] };
}

export interface MediaItem {
  id: string;
  projectId: string;
  kind: MediaKind;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  aspect: AspectRatio;
  duration?: number;
  prompt?: string;
  style?: string;
  analysis?: Analysis;
  isDemo: boolean;
  createdAt: string;
  /** Short-lived signed links from the API. */
  url: string;
  thumbnailUrl: string;
  downloadUrl: string;
}

export interface Generation {
  id: string;
  projectId: string;
  sourceAssetId: string;
  parentGenerationId?: string;
  type: "image" | "video";
  prompt: string;
  style: string;
  settings: { aspectRatio: AspectRatio; outputs?: number; duration?: number };
  provider: string;
  status: GenerationStatus;
  stage?: string;
  progress?: number;
  errorMessage?: string;
  isDemo: boolean;
  label: string;
  stageLabel?: string;
  model?: string;
  outputs: MediaItem[];
  createdAt: string;
  completedAt?: string;
}

export interface ActivityItem {
  id: string;
  projectId: string;
  projectName?: string;
  type: "image" | "video";
  status: GenerationStatus;
  label: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Usage {
  images: { used: number; limit: number };
  videos: { used: number; limit: number };
  analyses: { used: number; limit: number };
  storage: { usedBytes: number; limitBytes: number };
  resetsAt: string;
  history: { day: string; count: number }[];
}

export interface DashboardStats {
  projects: number;
  activeProjects: number;
  imagesGenerated: number;
  videosGenerated: number;
  activeGenerations: number;
  usage: { images: { used: number; limit: number }; videos: { used: number; limit: number }; resetsAt: string };
  checklist: { createdProject: boolean; uploadedImage: boolean; requestedImage: boolean; requestedVideo: boolean };
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
