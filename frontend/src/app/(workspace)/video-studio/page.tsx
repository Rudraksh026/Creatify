import type { Metadata } from "next";
import { Suspense } from "react";
import { VideoStudioView } from "@/features/video-studio/video-studio-view";

export const metadata: Metadata = { title: "Video Studio" };

export default function Page() {
  return (
    <Suspense>
      <VideoStudioView />
    </Suspense>
  );
}
