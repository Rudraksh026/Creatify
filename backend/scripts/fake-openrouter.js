// A small stand-in for the OpenRouter API, used to test the real adapter without a key or any cost.
// It follows the documented endpoints: POST /images, POST /chat/completions, POST/GET /videos.
// Prompt keywords trigger failures: POLICYBLOCK, RATELIMIT (first call only), VIDFAIL.
const http = require("node:http");
const sharp = require("sharp");

const PORT = Number(process.env.FAKE_PORT || 5055);
const KEY = "test-key";
const videos = new Map();
const seen = new Set();
const stats = { images: 0, chats: 0, videos: 0, byPrompt: {} };
let nextId = 1;

const send = (res, status, body, headers = {}) => {
  const isBuf = Buffer.isBuffer(body);
  res.writeHead(status, { "Content-Type": isBuf ? "video/mp4" : "application/json", ...headers });
  res.end(isBuf ? body : JSON.stringify(body));
};
const readJson = (req) =>
  new Promise((resolve) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => resolve(d ? JSON.parse(d) : {}));
  });
const png = (n) => sharp({ create: { width: 512, height: 512, channels: 3, background: { r: 40 + n * 40, g: 90, b: 200 } } }).png().toBuffer();

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const p = url.pathname.replace(/^\/api\/v1/, "");
    if (p === "/__stats") return send(res, 200, stats);
    if (req.headers.authorization !== `Bearer ${KEY}`) return send(res, 401, { error: { message: "Invalid API key" } });

    if (req.method === "POST" && p === "/images") {
      const b = await readJson(req);
      stats.images++;
      stats.byPrompt[b.prompt] = (stats.byPrompt[b.prompt] || 0) + 1;
      if (!b.input_references?.[0]?.image_url?.url?.startsWith("data:image/")) return send(res, 400, { error: { message: "input_references required" } });
      if (b.prompt.includes("POLICYBLOCK")) return send(res, 400, { error: { message: "Request blocked by safety policy" } });
      if (b.prompt.includes("RATELIMIT") && !seen.has(b.prompt)) {
        seen.add(b.prompt);
        return send(res, 429, { error: { message: "Rate limit exceeded" } });
      }
      return send(res, 200, { data: [{ b64_json: (await png(stats.images)).toString("base64") }], usage: { cost: 0.04 } });
    }

    if (req.method === "POST" && p === "/chat/completions") {
      const b = await readJson(req);
      stats.chats++;
      const text = b.messages[0].content[0].text;
      const analysis = { category: "Skincare serum", description: "A small amber glass dropper bottle with a white label.", colors: ["#B45309", "#FFFFFF", "not-a-colour"], characteristics: "Glass bottle, black cap, printed label.", suggestedStyles: ["Luxury and Premium", "Made Up Style", "Minimalist"] };
      const suggestions = { suggestions: [1, 2, 3].map((i) => ({ prompt: `Suggestion ${i}: the bottle on a calm backdrop with soft light.`, rationale: "Keeps the product the hero." })) };
      const payload = text.includes("analyse product photos") ? analysis : suggestions;
      // Wrapped in a code fence on purpose: real models often do this.
      return send(res, 200, { choices: [{ message: { content: "```json\n" + JSON.stringify(payload) + "\n```" } }], usage: { cost: 0.001 } });
    }

    if (req.method === "POST" && p === "/videos") {
      const b = await readJson(req);
      stats.videos++;
      if (!b.frame_images?.[0]?.image_url?.url || !b.duration || !b.aspect_ratio) return send(res, 400, { error: { message: "frame_images, duration and aspect_ratio required" } });
      const id = `vid-${nextId++}`;
      videos.set(id, { created: Date.now(), fail: b.prompt.includes("VIDFAIL") });
      return send(res, 202, { id, polling_url: `${url.origin}/api/v1/videos/${id}`, status: "pending" });
    }

    const m = p.match(/^\/videos\/([\w-]+)(\/content)?$/);
    if (req.method === "GET" && m) {
      const v = videos.get(m[1]);
      if (!v) return send(res, 404, { error: { message: "Not found" } });
      const age = (Date.now() - v.created) / 1000;
      if (m[2]) {
        const body = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(16), Buffer.alloc(300 * 1024, 7)]);
        return send(res, 200, body);
      }
      if (age < 1.2) return send(res, 200, { id: m[1], status: "pending" });
      if (age < 3) return send(res, 200, { id: m[1], status: "in_progress", progress: 0.5 });
      if (v.fail) return send(res, 200, { id: m[1], status: "failed", error: "Blocked by content moderation" });
      return send(res, 200, { id: m[1], status: "completed", unsigned_urls: [`${url.origin}/api/v1/videos/${m[1]}/content`], usage: { cost: 1.6 } });
    }
    send(res, 404, { error: { message: "Unknown route" } });
  })
  .listen(PORT, () => console.log(`Fake OpenRouter on http://localhost:${PORT}/api/v1`));
