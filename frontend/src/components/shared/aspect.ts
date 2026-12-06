import type { AspectRatio } from "@/types";

export function aspectToCssLocal(a: AspectRatio) {
  return a.replace(":", " / ");
}
