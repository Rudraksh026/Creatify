const sharp = require("sharp");
const { STYLES } = require("../../../validators/common");

// Demo provider. It composes the customer's own photo onto a styled backdrop. Not AI output.
const SIZES = { "1:1": [1024, 1024], "4:5": [896, 1120], "9:16": [720, 1280], "16:9": [1280, 720] };
const PALETTES = {
  "Luxury and Premium": ["#1E1B4B", "#7C3AED"],
  Minimalist: ["#E2E8F0", "#F8FAFC"],
  Cinematic: ["#0B1120", "#334155"],
  Lifestyle: ["#FDBA74", "#F472B6"],
  "Studio Photography": ["#CBD5E1", "#94A3B8"],
  "Modern Commercial": ["#0EA5E9", "#6366F1"],
  "Festive Advertising": ["#7F1D1D", "#F59E0B"],
};
const DEFAULT = ["#312E81", "#7C3AED"];

const submitted = new Map();

async function compose({ reference, aspectRatio, style, variant }) {
  const [w, h] = SIZES[aspectRatio] || SIZES["1:1"];
  const [a, b] = PALETTES[style] || DEFAULT;
  const angle = (variant * 35) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="l" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#l)"/>
    <ellipse cx="${w / 2}" cy="${h * 0.82}" rx="${w * 0.28}" ry="${h * 0.025}" fill="#000" opacity=".3"/>
    <rect x="${w - 190}" y="${h - 56}" width="170" height="34" rx="17" fill="#000" opacity=".45"/>
    <text x="${w - 105}" y="${h - 33}" font-family="sans-serif" font-size="17" font-weight="700" fill="#fff" text-anchor="middle">Demo output</text></svg>`;
  const product = await sharp(reference.buffer)
    .resize(Math.round(w * 0.62), Math.round(h * 0.62), { fit: "inside" })
    .png()
    .toBuffer();
  return sharp(Buffer.from(svg)).composite([{ input: product, gravity: "centre" }]).png().toBuffer();
}

module.exports = {
  name: "mock",
  isMock: true,

  async generateImages({ prompt, style, aspectRatio, count, reference }) {
    await new Promise((r) => setTimeout(r, 1500));
    const images = [];
    for (let i = 0; i < count; i++) images.push(await compose({ reference, aspectRatio, style, variant: i + prompt.length }));
    return { images, cost: undefined, failedCount: 0 };
  },

  async analyze({ reference }) {
    await new Promise((r) => setTimeout(r, 600));
    const { dominant } = await sharp(reference.buffer).stats();
    const hex = (c) => `#${[c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    return {
      data: {
        category: "Product (demo analysis)",
        description: "Demo analysis: a single product photographed on a plain background. Connect an AI provider for a real description.",
        colors: [hex(dominant)],
        characteristics: "Demo analysis only. Real analysis describes shape, material, and any visible label or logo.",
        suggestedStyles: STYLES.slice(0, 3),
      },
    };
  },

  async suggest({ style }) {
    await new Promise((r) => setTimeout(r, 500));
    const s = String(style || "modern commercial").toLowerCase();
    return {
      data: {
        suggestions: [
          { prompt: `Demo suggestion: the product centred on a clean ${s} backdrop with soft studio light and a gentle shadow.`, rationale: "Keeps the product the hero." },
          { prompt: `Demo suggestion: a ${s} scene with a simple background and warm natural light.`, rationale: "Adds atmosphere without clutter." },
          { prompt: `Demo suggestion: close framing on the packaging with ${s} styling.`, rationale: "Highlights the label and details." },
        ],
      },
    };
  },

  async submitVideo() {
    const taskId = `mock-${Math.random().toString(36).slice(2, 10)}`;
    submitted.set(taskId, Date.now());
    return { taskId };
  },

  async getVideoStatus(taskId) {
    const started = submitted.get(taskId) ?? 0; // Unknown after a restart: treat as finished.
    const elapsed = (Date.now() - started) / 1000;
    if (elapsed < 2) return { state: "queued" };
    if (elapsed < 7) return { state: "processing", progress: Math.min(95, Math.round((elapsed / 7) * 100)) };
    return { state: "completed", progress: 100, hasOutput: true };
  },

  // The demo "video" is a poster image. The interface plays it with the demo player.
  async downloadVideo(taskId, { reference, aspectRatio, style }) {
    return { buffer: await compose({ reference, aspectRatio, style, variant: 3 }), mime: "image/png" };
  },
};
