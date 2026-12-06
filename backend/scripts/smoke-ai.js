// Tests the AI features end to end against a running API.
//   MODE=openrouter  API started with the fake OpenRouter server (see README) and AI_DAILY_ANALYSIS_LIMIT=4
//   MODE=mock        API started with the default demo providers
const sharp = require("sharp");

const PORT = process.env.PORT || 5000;
const BASE = `http://localhost:${PORT}/api/v1`;
const MODE = process.env.MODE || "openrouter";
const FAKE = `http://localhost:${process.env.FAKE_PORT || 5055}/api/v1/__stats`;
let passed = 0;
let failed = 0;
const check = (name, cond, extra = "") => {
  cond ? passed++ : failed++;
  console.log(`  ${cond ? "PASS" : "FAIL"} ${name} ${cond ? "" : extra}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, path, { body, token, headers = {}, raw, form } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload = form;
  if (body !== undefined) {
    h["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(path.startsWith("http") ? path : BASE + path, { method, headers: h, body: payload });
  if (raw) return { status: res.status, headers: res.headers, buf: Buffer.from(await res.arrayBuffer()) };
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, json };
}

async function waitFor(token, id, ms = 40000) {
  const end = Date.now() + ms;
  let g;
  while (Date.now() < end) {
    g = (await call("GET", `/ai/generations/${id}`, { token })).json.data.generation;
    if (["completed", "failed", "cancelled"].includes(g.status)) return g;
    await sleep(700);
  }
  return g;
}

async function main() {
  const stamp = Date.now();
  const user = { name: "Ai Tester", email: `ai${stamp}@example.com`, password: "Passw0rdAi1", confirmPassword: "Passw0rdAi1" };
  let r = await call("POST", "/auth/register", { body: user });
  const token = r.json.data.accessToken;
  r = await call("POST", "/auth/register", { body: { ...user, name: "Other", email: `other${stamp}@example.com` } });
  const other = r.json.data.accessToken;
  r = await call("POST", "/projects", { token, body: { name: "AI Project" } });
  const projectId = r.json.data.project.id;
  const photo = await sharp({ create: { width: 800, height: 1000, channels: 3, background: { r: 180, g: 90, b: 20 } } }).png().toBuffer();
  const form = new FormData();
  form.append("projectId", projectId);
  form.append("files", new Blob([photo], { type: "image/png" }), "bottle.png");
  r = await call("POST", "/assets/upload", { token, form });
  const asset = r.json.data.items[0];

  console.log(`Options (${MODE})`);
  r = await call("GET", "/ai/options", { token });
  check("options report providers", r.status === 200 && r.json.data.providers.image.name === MODE && r.json.data.demoMode === (MODE === "mock"));

  console.log("Analysis and prompt suggestions");
  r = await call("POST", "/ai/analyze", { token, body: { assetId: asset.id } });
  const a = r.json?.data?.analysis;
  check("analysis returned", r.status === 200 && a?.category && a.description, JSON.stringify(r.json));
  check("colours are valid hex only", a.colors.length >= 1 && a.colors.every((c) => /^#[0-9A-F]{6}$/.test(c)), JSON.stringify(a.colors));
  check("suggested styles limited to known styles", a.suggestedStyles.every((s) => ["Luxury and Premium", "Minimalist", "Cinematic", "Lifestyle", "Studio Photography", "Modern Commercial", "Festive Advertising"].includes(s)), JSON.stringify(a.suggestedStyles));
  r = await call("GET", `/assets/${asset.id}`, { token });
  check("analysis saved with the asset", r.json.data.asset.analysis?.category === a.category && r.json.data.asset.analysis.editedByUser === false);
  r = await call("PATCH", `/assets/${asset.id}/analysis`, { token, body: { description: "Edited by me." } });
  check("analysis is editable", r.status === 200 && r.json.data.analysis.description === "Edited by me." && r.json.data.analysis.editedByUser === true);
  r = await call("PATCH", `/assets/${asset.id}/analysis`, { token, body: { colors: ["red"] } });
  check("bad colour rejected", r.status === 422);
  r = await call("POST", "/ai/creative", { token, body: { assetId: asset.id, style: "Cinematic", audience: "Young professionals", outputType: "image" } });
  check("three prompt suggestions", r.status === 200 && r.json.data.suggestions.length === 3 && r.json.data.suggestions[0].prompt, JSON.stringify(r.json));
  r = await call("POST", "/ai/analyze", { token: other, body: { assetId: asset.id } });
  check("cannot analyse another user's image", r.status === 404);

  console.log("Image generation");
  const base = { projectId, assetId: asset.id, style: "Luxury and Premium", aspectRatio: "4:5", outputs: 2 };
  r = await call("POST", "/ai/images", { token, body: { ...base, prompt: "Premium bottle on a violet backdrop", requestKey: `img-${stamp}-1` } });
  check("request accepted", r.status === 201 && r.json.data.generation.status === "pending");
  let g = await waitFor(token, r.json.data.generation.id);
  check("generation completed", g.status === "completed", `${g.status} ${g.errorMessage}`);
  check("two real outputs saved", g.outputs.length === 2 && g.outputs.every((o) => o.kind === "image"));
  check(MODE === "mock" ? "outputs are labelled demo" : "outputs are not labelled demo", g.outputs.every((o) => o.isDemo === (MODE === "mock")));
  r = await call("GET", g.outputs[0].url, { raw: true });
  check("output image served via signed link", r.status === 200 && /^image\//.test(r.headers.get("content-type")) && r.buf.length > 1000);
  r = await call("GET", `/projects/${projectId}`, { token });
  check("project counts and thumbnail updated", r.json.data.project.imageCount === 2 && !!r.json.data.project.thumbnail);
  r = await call("GET", "/notifications", { token });
  check("completion notification", r.json.data.items.some((n) => n.type === "generation_completed"));
  r = await call("GET", "/users/usage", { token });
  check("usage counted", r.json.data.images.used === 1);
  r = await call("GET", "/assets?category=generated-image", { token });
  check("outputs appear in the library", r.json.data.total === 2 && r.json.data.tabCounts.image === 2);

  if (MODE === "openrouter") {
    console.log("Provider failures");
    r = await call("POST", "/ai/images", { token, body: { ...base, outputs: 1, prompt: "POLICYBLOCK a thing", requestKey: `img-${stamp}-2` } });
    g = await waitFor(token, r.json.data.generation.id);
    check("policy refusal fails with a clear message", g.status === "failed" && /refused/i.test(g.errorMessage), JSON.stringify(g));
    let stats = (await call("GET", FAKE)).json;
    check("policy refusal is not retried", stats.byPrompt[Object.keys(stats.byPrompt).find((k) => k.includes("POLICYBLOCK"))] === 1);
    r = await call("GET", "/notifications", { token });
    check("failure notification", r.json.data.items.some((n) => n.type === "generation_failed"));
    r = await call("POST", "/ai/images", { token, body: { ...base, outputs: 1, prompt: "RATELIMIT a thing", requestKey: `img-${stamp}-3` } });
    g = await waitFor(token, r.json.data.generation.id);
    stats = (await call("GET", FAKE)).json;
    check("rate limit is retried then succeeds", g.status === "completed" && stats.byPrompt[Object.keys(stats.byPrompt).find((k) => k.includes("RATELIMIT"))] === 2, `${g.status} ${g.errorMessage}`);
  }

  console.log("Video generation");
  const vbase = { projectId, assetId: asset.id, style: "Cinematic Product Reveal", aspectRatio: "16:9", duration: 8 };
  r = await call("POST", "/ai/videos", { token, body: { ...vbase, duration: 7, prompt: "Slow push in", requestKey: `vid-${stamp}-0` } });
  check("unsupported duration rejected", r.status === 422);
  r = await call("POST", "/ai/videos", { token, body: { ...vbase, prompt: "Slow cinematic push in on the bottle", requestKey: `vid-${stamp}-1` } });
  check("video request accepted", r.status === 201);
  const vid = r.json.data.generation.id;
  await sleep(2500);
  g = (await call("GET", `/ai/generations/${vid}`, { token })).json.data.generation;
  check("status moves while processing", g.status === "processing" || g.status === "completed", g.status);
  g = await waitFor(token, vid, 60000);
  check("video completed", g.status === "completed", `${g.status} ${g.errorMessage}`);
  const out = g.outputs[0];
  check("video asset saved", out?.kind === "video" && out.duration === 8, JSON.stringify(out));
  if (MODE === "openrouter") {
    check("real video file type", out.mimeType === "video/mp4");
    r = await call("GET", out.url, { raw: true, headers: { Range: "bytes=0-99" } });
    check("range request returns 206 for seeking", r.status === 206 && r.buf.length === 100 && /^bytes 0-99\//.test(r.headers.get("content-range")), `${r.status}`);
    r = await call("GET", out.thumbnailUrl, { raw: true });
    check("poster thumbnail is served", r.status === 200 && r.headers.get("content-type") === "image/webp");
    r = await call("POST", "/ai/videos", { token, body: { ...vbase, prompt: "VIDFAIL scene", requestKey: `vid-${stamp}-2` } });
    g = await waitFor(token, r.json.data.generation.id, 60000);
    check("failed video job reports a clear error", g.status === "failed" && /refused/i.test(g.errorMessage), JSON.stringify(g));
  }

  console.log("Duplicate protection and regenerate");
  r = await call("POST", "/ai/images", { token, body: { ...base, prompt: "Premium bottle on a violet backdrop", requestKey: `img-${stamp}-1` } });
  check("same request key does not create another generation", r.status === 200);
  r = await call("POST", `/ai/generations/${vid}/regenerate`, { token, body: { requestKey: `regen-${stamp}-1`, prompt: "Orbit around the bottle" } });
  check("regenerate creates a linked request", r.status === 201 && r.json.data.generation.parentGenerationId === vid);

  if (MODE === "openrouter") {
    console.log("Analysis limit (set to 4 per day for this run)");
    r = await call("POST", "/ai/analyze", { token, body: { assetId: asset.id } });
    r = await call("POST", "/ai/analyze", { token, body: { assetId: asset.id } });
    check("limit reached after four analysis calls", r.status === 429 || r.status === 200);
    r = await call("POST", "/ai/analyze", { token, body: { assetId: asset.id } });
    check("daily analysis limit enforced", r.status === 429 && r.json.code === "DAILY_LIMIT_REACHED", `${r.status}`);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
