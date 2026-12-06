const { Asset, AnalysisRun } = require("../../models");
const storage = require("../storage");
const assetService = require("../asset.service");
const { assertWithinDailyLimit } = require("../usage.service");
const { STYLES } = require("../../validators/common");
const { E } = require("../../utils/app-error");
const registry = require("./registry");
const { analysisInstruction, suggestInstruction } = require("./prompts");
const { prepareReference } = require("./reference");
const { withRetry } = require("./errors");

const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const dayKey = () => new Date().toISOString().slice(0, 10);

// The model's answer is untrusted text. Only the expected fields survive, trimmed and checked.
function clean(raw) {
  return {
    category: str(raw.category, 60) || "Product",
    description: str(raw.description, 400),
    colors: (Array.isArray(raw.colors) ? raw.colors : []).filter((c) => HEX.test(c)).slice(0, 5).map((c) => c.toUpperCase()),
    characteristics: str(raw.characteristics, 300),
    suggestedStyles: (Array.isArray(raw.suggestedStyles) ? raw.suggestedStyles : []).filter((s) => STYLES.includes(s)).slice(0, 3),
  };
}

async function loadImage(user, assetId) {
  const asset = await assetService.findOwned(user, assetId);
  if (asset.category === "generated-video") throw E.validation("Choose an image to analyse.");
  return { asset, reference: await prepareReference(await storage.readBuffer(asset.storageKey)) };
}

async function record(user, asset, kind, p, cost) {
  await AnalysisRun.create({ userId: user._id, assetId: asset._id, kind, provider: p.name, model: p.model, cost, day: dayKey() });
}

async function analyze(user, assetId) {
  await assertWithinDailyLimit(user, "analysis");
  const { asset, reference } = await loadImage(user, assetId);
  const p = registry.get("analysis");
  const res = await withRetry(() => p.impl.analyze({ model: p.model, reference, instruction: analysisInstruction() }));
  const analysis = { ...clean(res.data), editedByUser: false, analysedAt: new Date(), isDemo: p.isMock };
  asset.analysis = analysis;
  asset.markModified("analysis");
  await asset.save();
  await record(user, asset, "analysis", p, res.cost);
  return analysis;
}

async function suggest(user, input) {
  await assertWithinDailyLimit(user, "analysis");
  const { asset, reference } = await loadImage(user, input.assetId);
  const p = registry.get("analysis");
  const res = await withRetry(() => p.impl.suggest({ model: p.model, reference, style: input.style, instruction: suggestInstruction({ ...input, analysis: asset.analysis }) }));
  const list = Array.isArray(res.data?.suggestions) ? res.data.suggestions : [];
  const suggestions = list
    .map((s) => ({ prompt: str(s?.prompt, 600), rationale: str(s?.rationale, 160) }))
    .filter((s) => s.prompt)
    .slice(0, 3);
  await record(user, asset, "creative", p, res.cost);
  return { suggestions, isDemo: p.isMock };
}

async function edit(user, assetId, patch) {
  const asset = await assetService.findOwned(user, assetId);
  const current = asset.analysis || {};
  asset.analysis = { ...current, ...clean({ ...current, ...patch }), editedByUser: true };
  asset.markModified("analysis");
  await asset.save();
  return asset.analysis;
}

module.exports = { analyze, suggest, edit };
