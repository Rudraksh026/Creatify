const env = require("../config/env");
const { Asset, Generation, Project } = require("../models");
const { AppError, E } = require("../utils/app-error");
const { assertWithinDailyLimit } = require("./usage.service");
const assetService = require("./asset.service");
const registry = require("./ai/registry");
const runner = require("./ai/runner");

const STAGE_TEXT = { preparing: "Preparing your image", generating: "Creating", saving: "Saving results", downloading: "Downloading the video", done: "Done" };

const label = (g) =>
  g.type === "image"
    ? `${g.settings.outputs || 1} image${(g.settings.outputs || 1) === 1 ? "" : "s"}, ${g.style}`
    : `${g.style}, ${g.settings.duration || 8} s`;

async function toDto(g, { withOutputs = true } = {}) {
  const outputs = withOutputs ? (await Asset.find({ generationId: g._id })).map(assetService.toDto) : [];
  return {
    id: String(g._id),
    projectId: String(g.projectId),
    sourceAssetId: String(g.sourceAssetId),
    parentGenerationId: g.parentGenerationId ? String(g.parentGenerationId) : undefined,
    type: g.type,
    prompt: g.prompt,
    style: g.style,
    settings: g.settings,
    provider: g.provider,
    status: g.status,
    stage: g.stage,
    progress: g.progress,
    errorMessage: g.errorMessage,
    isDemo: g.isDemo,
    label: label(g),
    stageLabel: g.status === "processing" ? STAGE_TEXT[g.stage] || "Working" : g.status === "pending" ? "Waiting to start" : undefined,
    model: g.model,
    outputs,
    createdAt: g.createdAt,
    completedAt: g.completedAt,
  };
}

async function create(user, type, input, { parent } = {}) {
  // The same request key always returns the same generation, so retries never create duplicates.
  const duplicate = await Generation.findOne({ userId: user._id, requestKey: input.requestKey });
  if (duplicate) return { generation: await toDto(duplicate), duplicate: true };

  const project = await Project.findOne({ _id: input.projectId, userId: user._id });
  if (!project) throw E.notFound("That project");
  const asset = await Asset.findOne({ _id: input.assetId, userId: user._id, projectId: project._id });
  if (!asset) throw E.notFound("That source image");
  if (asset.category === "generated-video") throw E.validation("Choose an image as the source.");

  await assertWithinDailyLimit(user, type);
  const active = await Generation.countDocuments({ userId: user._id, status: { $in: ["pending", "processing"] } });
  if (active >= env.MAX_CONCURRENT_GENERATIONS) {
    throw new AppError(429, "TOO_MANY_ACTIVE", `You can run ${env.MAX_CONCURRENT_GENERATIONS} generations at once. Wait for one to finish or cancel one.`);
  }

  const prov = env.AI_AUTORUN ? registry.describe(type) : { name: "none", model: undefined, isMock: false };
  const g = await Generation.create({
    userId: user._id,
    projectId: project._id,
    sourceAssetId: asset._id,
    type,
    parentGenerationId: parent?._id,
    requestKey: input.requestKey,
    prompt: input.prompt,
    negativePrompt: input.negativePrompt,
    style: input.style,
    settings: { aspectRatio: input.aspectRatio, outputs: type === "image" ? input.outputs : undefined, duration: type === "video" ? input.duration : undefined },
    provider: prov.name,
    model: prov.model,
    isDemo: prov.isMock,
    status: "pending",
    stage: "queued",
  });
  if (env.AI_AUTORUN) runner.enqueue(g._id);
  await Project.updateOne({ _id: project._id }, { $set: { updatedAt: new Date() } });
  return { generation: await toDto(g), duplicate: false };
}

async function findOwned(user, id) {
  const g = await Generation.findOne({ _id: id, userId: user._id });
  if (!g) throw E.notFound("That generation");
  return g;
}

async function list(user, q) {
  const filter = { userId: user._id };
  if (q.status === "active") filter.status = { $in: ["pending", "processing"] };
  else if (q.status) filter.status = q.status;
  if (q.type) filter.type = q.type;
  if (q.projectId) filter.projectId = q.projectId;
  const [items, total] = await Promise.all([
    Generation.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.pageSize).limit(q.pageSize),
    Generation.countDocuments(filter),
  ]);
  return { items: await Promise.all(items.map((g) => toDto(g))), total };
}

async function cancel(user, id) {
  const g = await findOwned(user, id);
  if (g.status !== "pending") throw E.conflict("GENERATION_NOT_CANCELLABLE", "This generation has already started and can not be cancelled.");
  g.status = "cancelled";
  g.completedAt = new Date();
  await g.save();
  return toDto(g);
}

async function regenerate(user, id, overrides) {
  const parent = await findOwned(user, id);
  const input = {
    projectId: String(parent.projectId),
    assetId: String(parent.sourceAssetId),
    prompt: overrides.prompt ?? parent.prompt,
    negativePrompt: parent.negativePrompt,
    style: parent.style,
    aspectRatio: overrides.aspectRatio ?? parent.settings.aspectRatio,
    outputs: overrides.outputs ?? parent.settings.outputs,
    duration: overrides.duration ?? parent.settings.duration,
    requestKey: overrides.requestKey,
  };
  return create(user, parent.type, input, { parent });
}

module.exports = { toDto, create, findOwned, list, cancel, regenerate, label };
