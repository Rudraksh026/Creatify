import type { Metadata } from "next";
import { Suspense } from "react";
import { ImageStudioView } from "@/features/image-studio/image-studio-view";

export const metadata: Metadata = { title: "Image Studio" };

export default function Page() {
  return (
    <Suspense>
      <ImageStudioView />
    </Suspense>
  );
}
