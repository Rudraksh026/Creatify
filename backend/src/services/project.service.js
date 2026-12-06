const { Project, Asset, Generation } = require("../models");
const storage = require("./storage");
const { E } = require("../utils/app-error");
const escapeRegex = require("../utils/escape-regex");

const SORTS = { updated: { updatedAt: -1 }, name: { name: 1 }, created: { createdAt: -1 } };

async function thumbnailMap(projects) {
  const ids = projects.map((p) => p.thumbnailAssetId).filter(Boolean);
  if (!ids.length) return {};
  const assets = await Asset.find({ _id: { $in: ids } });
  return Object.fromEntries(assets.map((a) => [String(a._id), storage.getSignedUrl(a.thumbnailKey || a.storageKey)]));
}

function toDto(p, thumbs = {}) {
  return {
    id: String(p._id),
    name: p.name,
    description: p.description || "",
    productName: p.productName || "",
    status: p.status,
    thumbnail: p.thumbnailAssetId ? thumbs[String(p.thumbnailAssetId)] ?? null : null,
    assetCount: p.counts?.assets ?? 0,
    imageCount: p.counts?.images ?? 0,
    videoCount: p.counts?.videos ?? 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

async function findOwned(user, id) {
  const project = await Project.findOne({ _id: id, userId: user._id });
  if (!project) throw E.notFound("That project");
  return project;
}

async function create(user, input) {
  return Project.create({ userId: user._id, ...input });
}

async function list(user, q) {
  const filter = { userId: user._id };
  if (q.status) filter.status = q.status;
  if (q.search) filter.name = { $regex: escapeRegex(q.search), $options: "i" };
  const [items, total] = await Promise.all([
    Project.find(filter).sort(SORTS[q.sort]).skip((q.page - 1) * q.pageSize).limit(q.pageSize),
    Project.countDocuments(filter),
  ]);
  const thumbs = await thumbnailMap(items);
  return { items: items.map((p) => toDto(p, thumbs)), total };
}

async function getDto(user, id) {
  const p = await findOwned(user, id);
  return toDto(p, await thumbnailMap([p]));
}

async function update(user, id, patch) {
  const p = await findOwned(user, id);
  Object.assign(p, patch);
  await p.save();
  return toDto(p, await thumbnailMap([p]));
}

/** Recomputes asset counts and picks the thumbnail: latest generated image, else the first upload. */
async function recount(projectId) {
  const rows = await Asset.aggregate([{ $match: { projectId } }, { $group: { _id: "$category", n: { $sum: 1 } } }]);
  const n = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const latestImage = await Asset.findOne({ projectId, category: "generated-image" }).sort({ createdAt: -1 });
  const firstUpload = latestImage ? null : await Asset.findOne({ projectId, category: "uploaded" }).sort({ createdAt: 1 });
  await Project.updateOne(
    { _id: projectId },
    {
      $set: {
        counts: { assets: n.uploaded || 0, images: n["generated-image"] || 0, videos: n["generated-video"] || 0 },
        thumbnailAssetId: (latestImage || firstUpload)?._id ?? null,
      },
    },
  );
}

async function remove(user, id) {
  const p = await findOwned(user, id);
  const assets = await Asset.find({ projectId: p._id });
  await Promise.all(assets.flatMap((a) => [storage.remove(a.storageKey), storage.remove(a.thumbnailKey)]).map((x) => x.catch(() => {})));
  await Promise.all([Asset.deleteMany({ projectId: p._id }), Generation.deleteMany({ projectId: p._id })]);
  await Project.deleteOne({ _id: p._id });
  return { assets: assets.length };
}

module.exports = { toDto, findOwned, create, list, getDto, update, recount, remove, thumbnailMap };
