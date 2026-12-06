const crypto = require("node:crypto");
const sharp = require("sharp");
const env = require("../../config/env");
const { Asset, Generation, GeneratedMedia, Project, UsageRecord, User } = require("../../models");
const storage = require("../storage");
const projectService = require("../project.service");
const { createNotification } = require("../notification.service");
const { detectImageType, nearestAspect } = require("../../utils/image");
const registry = require("./registry");
const { imagePrompt, videoPrompt } = require("./prompts");
const { prepareReference } = require("./reference");
const { ProviderError, withRetry, sleep } = require("./errors");

/**
 * Runs generations inside the API process. The job logic is isolated here so Phase 4 can move it into a
 * queue worker without changes to the provider adapters. State is kept in the database, so a restart
 * resumes video polling instead of starting over.
 */
const attempts = () => ({ attempts: env.AI_PROVIDER_MAX_ATTEMPTS });
const log = (...a) => console.log("[ai]", ...a);

let active = 0;
const waiting = [];
function schedule(fn) {
  return new Promise((resolve, reject) => {
    const go = () => {
      active++;
      fn()
        .then(resolve, reject)
        .finally(() => {
          active--;
          waiting.shift()?.();
        });
    };
    active < env.AI_WORKER_CONCURRENCY ? go() : waiting.push(go);
  });
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "creatify";
const dayKey = () => new Date().toISOString().slice(0, 10);
const setStage = (id, stage, progress) => Generation.updateOne({ _id: id }, { $set: { stage, ...(progress !== undefined && { progress }) } });

async function claim(id) {
  return Generation.findOneAndUpdate(
    { _id: id, status: "pending" },
    { $set: { status: "processing", stage: "preparing", startedAt: new Date() }, $inc: { attempts: 1 } },
    { returnDocument: "after" },
  );
}

async function notify(g, ok, text) {
  const user = await User.findById(g.userId).select("preferences");
  if (!user) return;
  if (ok ? user.preferences?.notifyComplete === false : user.preferences?.notifyFailure === false) return;
  await createNotification(g.userId, ok ? "generation_completed" : "generation_failed", text, { kind: "generation", id: String(g._id) });
}

async function fail(g, err) {
  const known = err instanceof ProviderError;
  if (!known) console.error("[ai] unexpected error", err);
  else log(`generation ${g._id} failed (${err.klass}): ${err.message}`);
  const klass = known ? err.klass : "internal";
  const message = known ? err.userMessage : "Something went wrong on our side. Try again, or contact support.";
  await Generation.updateOne(
    { _id: g._id },
    { $set: { status: "failed", stage: undefined, errorClass: klass, errorMessage: message, errorDetail: known ? err.message : String(err?.message || err), completedAt: new Date() } },
  );
  const project = await Project.findById(g.projectId).select("name");
  await notify(g, false, `Your ${g.type} for "${project?.name ?? "a project"}" could not be created. ${message}`);
}

async function recordUsage(g, provider, count, cost) {
  try {
    await UsageRecord.create({ userId: g.userId, generationId: g._id, kind: g.type, provider: provider.name, model: provider.model, creditsUsed: count, estimatedCost: cost, day: dayKey() });
  } catch (e) {
    if (e.code !== 11000) throw e; // Already recorded.
  }
}

async function storeAsset(g, project, { buffer, mime, ext, category, index, isVideo, duration }) {
  const id = crypto.randomBytes(12).toString("hex");
  const base = `creatify/${g.userId}/${g.projectId}`;
  const storageKey = `${base}/generated/${id}.${ext}`;
  const thumbnailKey = `${base}/thumbnails/${id}.webp`;
  let width;
  let height;
  let thumb;
  try {
    const src = sharp(buffer);
    if (!isVideo || mime.startsWith("image/")) {
      const meta = await src.metadata();
      width = meta.width;
      height = meta.height;
    }
    thumb = await sharp(isVideo && !mime.startsWith("image/") ? g.__poster : buffer).rotate().resize(480, 480, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  } catch {
    return null;
  }
  await storage.put(storageKey, buffer);
  await storage.put(thumbnailKey, thumb);
  const generator = registry.describe(g.type === "image" ? "image" : "video");
  const asset = await Asset.create({
    userId: g.userId,
    projectId: g.projectId,
    category,
    fileName: `${slug(project?.name)}-${String(g._id).slice(-4)}-${index + 1}.${ext}`,
    storageProvider: storage.name,
    storageKey,
    thumbnailKey,
    mimeType: mime,
    fileSize: buffer.length,
    width,
    height,
    aspectRatio: isVideo ? g.settings.aspectRatio : width && height ? nearestAspect(width, height) : g.settings.aspectRatio,
    duration,
    generationId: g._id,
    prompt: g.prompt,
    style: g.style,
    isDemo: generator.isMock,
  });
  await GeneratedMedia.create({ generationId: g._id, projectId: g.projectId, userId: g.userId, assetId: asset._id, mediaType: g.type, aspectRatio: asset.aspectRatio, format: ext });
  return asset;
}

async function complete(g, project, provider, count, cost) {
  await Generation.updateOne({ _id: g._id }, { $set: { status: "completed", stage: "done", progress: 100, completedAt: new Date() } });
  await recordUsage(g, provider, count, cost);
  await projectService.recount(g.projectId);
  await notify(g, true, `Your ${g.type === "image" ? (count === 1 ? "image is" : "images are") : "video is"} ready in "${project?.name ?? "your project"}".`);
}

async function loadSource(g) {
  const source = await Asset.findById(g.sourceAssetId);
  if (!source) throw new ProviderError("validation", "The source image no longer exists.");
  return prepareReference(await storage.readBuffer(source.storageKey));
}

async function runImage(g) {
  const provider = registry.get("image");
  const project = await Project.findById(g.projectId).select("name");
  const reference = await loadSource(g);
  await setStage(g._id, "generating", 10);
  await Generation.updateOne({ _id: g._id }, { $set: { provider: provider.name, model: provider.model } });
  const result = await withRetry(
    () => provider.impl.generateImages({ model: provider.model, prompt: imagePrompt(g.prompt, g.style), style: g.style, aspectRatio: g.settings.aspectRatio, count: g.settings.outputs || 1, reference }),
    attempts(),
  );
  await setStage(g._id, "saving", 80);
  let saved = 0;
  for (let i = 0; i < result.images.length; i++) {
    const type = detectImageType(result.images[i]);
    if (!type) continue;
    if (await storeAsset(g, project, { buffer: result.images[i], mime: type.mime, ext: type.ext, category: "generated-image", index: i })) saved++;
  }
  if (!saved) throw new ProviderError("provider_error", "The provider returned no usable images.");
  await complete(g, project, provider, saved, result.cost);
}

async function pollUntilDone(g, provider) {
  const deadline = new Date(g.startedAt || Date.now()).getTime() + env.AI_VIDEO_TIMEOUT_MINUTES * 60000;
  for (;;) {
    const st = await withRetry(() => provider.impl.getVideoStatus(g.providerTaskId), attempts());
    if (st.progress !== undefined) await setStage(g._id, "generating", st.progress);
    if (st.state === "completed") return st;
    if (st.state === "failed") {
      throw new ProviderError(/safety|policy|moderation|blocked|prohibited/i.test(st.error || "") ? "content_policy" : "provider_error", `Video job failed: ${st.error || "unknown error"}`);
    }
    if (Date.now() > deadline) throw new ProviderError("timeout", "The video did not finish in time.");
    await sleep(env.AI_VIDEO_POLL_SECONDS * 1000);
  }
}

async function finishVideo(g) {
  const provider = registry.get("video");
  const project = await Project.findById(g.projectId).select("name");
  const status = await pollUntilDone(g, provider);
  await schedule(async () => {
    await setStage(g._id, "downloading", 90);
    const source = await Asset.findById(g.sourceAssetId);
    const reference = await loadSource(g);
    const d = await withRetry(() => provider.impl.downloadVideo(g.providerTaskId, { reference, aspectRatio: g.settings.aspectRatio, style: g.style }), attempts());
    const buffer = Buffer.isBuffer(d) ? d : d.buffer;
    const mime = Buffer.isBuffer(d) ? "video/mp4" : d.mime;
    const isImage = mime.startsWith("image/");
    if (!isImage && !(buffer.subarray(4, 8).toString("ascii") === "ftyp" || buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])))) {
      throw new ProviderError("provider_error", "The provider returned a file that is not a video.");
    }
    g.__poster = source ? await storage.readBuffer(source.thumbnailKey || source.storageKey) : buffer;
    await setStage(g._id, "saving", 95);
    const asset = await storeAsset(g, project, { buffer, mime, ext: isImage ? "png" : mime === "video/webm" ? "webm" : "mp4", category: "generated-video", index: 0, isVideo: true, duration: g.settings.duration });
    if (!asset) throw new ProviderError("provider_error", "The video could not be saved.");
    await complete(g, project, provider, 1, status.cost);
  });
}

async function runVideo(g) {
  const provider = registry.get("video");
  await schedule(async () => {
    const reference = await loadSource(g);
    const { taskId } = await withRetry(
      () => provider.impl.submitVideo({ model: provider.model, prompt: videoPrompt(g.prompt, g.style), duration: g.settings.duration, aspectRatio: g.settings.aspectRatio, reference }),
      attempts(),
    );
    // Saved before polling so a restart can pick the same job up and never submits twice.
    await Generation.updateOne({ _id: g._id }, { $set: { providerTaskId: taskId, provider: provider.name, model: provider.model, stage: "generating", progress: 5 } });
    g.providerTaskId = taskId;
  });
  await finishVideo(g);
}

async function run(id) {
  const g = await claim(id);
  if (!g) return;
  try {
    if (g.type === "image") await schedule(() => runImage(g));
    else await runVideo(g);
  } catch (err) {
    await fail(g, err);
  }
}

function enqueue(id) {
  setImmediate(() => run(String(id)).catch((e) => console.error("[ai] runner crashed", e)));
}

/** At start-up: continue video jobs the provider already accepted, start waiting ones, fail the rest. */
async function recover() {
  const open = await Generation.find({ status: { $in: ["pending", "processing"] } });
  for (const g of open) {
    if (g.status === "pending") {
      if (env.AI_AUTORUN) enqueue(g._id);
    } else if (g.type === "video" && g.providerTaskId) {
      log(`resuming video ${g._id}`);
      finishVideo(g).catch((err) => fail(g, err));
    } else {
      const err = new ProviderError("provider_error", "Interrupted by a restart");
      err.userMessage = "This request was interrupted by a server restart. Please try again.";
      await fail(g, err);
    }
  }
  if (open.length) log(`recovered ${open.length} open generation(s)`);
}

module.exports = { enqueue, recover };
