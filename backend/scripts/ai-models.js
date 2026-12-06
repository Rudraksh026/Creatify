// Lists OpenRouter models that can make images or videos, so you can pick AI_IMAGE_MODEL and AI_VIDEO_MODEL.
// Usage: npm run ai:models            (needs no API key)
//        npm run ai:models -- seedance (optional text filter)
const base = (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "");
const filter = (process.argv[2] || "").toLowerCase();

async function list(kind, path) {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) return console.log(`\n${kind}: could not load (${res.status})`);
  const json = await res.json();
  const items = (json.data || []).filter((m) => !filter || JSON.stringify(m).toLowerCase().includes(filter));
  console.log(`\n=== ${kind} models (${items.length}) ===`);
  for (const m of items) {
    const extra = [m.supported_durations && `durations ${m.supported_durations.join("/")}s`, m.supported_aspect_ratios && `ratios ${m.supported_aspect_ratios.join(" ")}`, m.supported_frame_images && `frames ${m.supported_frame_images.join("/")}`, m.input_references && `reference images: ${JSON.stringify(m.input_references)}`].filter(Boolean).join(" | ");
    console.log(`- ${m.id}${extra ? `\n    ${extra}` : ""}`);
  }
}

(async () => {
  await list("Image", "/images/models");
  await list("Video", "/videos/models");
  console.log("\nPut the ids you choose in backend/.env as AI_IMAGE_MODEL and AI_VIDEO_MODEL.");
  console.log("Check each model's price and the fields above on openrouter.ai before you use it. Video can cost per second.");
})().catch((e) => console.error("Failed:", e.message));
