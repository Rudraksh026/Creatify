import type { AspectRatio } from "@/types";

/** Static choices shown in the studios. They match the options the API accepts. */
export const DEMO_IMG = (name: string) => `/images/demo/${name}.svg`;

export const IMAGE_STYLES = [
  { name: "Luxury and Premium", hint: "Rich, elegant, high-end" },
  { name: "Minimalist", hint: "Clean, calm, lots of space" },
  { name: "Cinematic", hint: "Dramatic light and depth" },
  { name: "Lifestyle", hint: "Real-life, natural scenes" },
  { name: "Studio Photography", hint: "Crisp, controlled lighting" },
  { name: "Modern Commercial", hint: "Bold, clear, campaign-ready" },
  { name: "Festive Advertising", hint: "Warm, celebratory mood" },
] as const;

export const VIDEO_STYLES = [
  "Cinematic Product Reveal",
  "Luxury Brand Commercial",
  "Slow Motion Product Showcase",
  "Rotating Product Display",
  "Lifestyle Advertisement",
  "Studio Product Presentation",
] as const;

export const ASPECTS: { value: AspectRatio; use: string }[] = [
  { value: "1:1", use: "Square ad" },
  { value: "4:5", use: "Feed post" },
  { value: "9:16", use: "Story or reel" },
  { value: "16:9", use: "Landscape" },
];
