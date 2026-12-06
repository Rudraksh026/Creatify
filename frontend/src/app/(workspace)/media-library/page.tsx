import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaLibraryView } from "@/features/media-library/media-library-view";

export const metadata: Metadata = { title: "Media Library" };

export default function Page() {
  return (
    <Suspense>
      <MediaLibraryView />
    </Suspense>
  );
}
