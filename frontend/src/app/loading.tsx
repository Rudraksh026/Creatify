import { BrandMark } from "@/components/layout/brand";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Loading Creatify">
      <BrandMark className="h-12 w-12 animate-pulse" />
    </div>
  );
}
