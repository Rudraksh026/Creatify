const crypto = require("node:crypto");
const sharp = require("sharp");
const env = require("../config/env");
const { Asset, Project } = require("../models");
const storage = require("./storage");
const { E } = require("../utils/app-error");
const escapeRegex = require("../utils/escape-regex");
const { detectImageType, nearestAspect, safeFileName } = require("../utils/image");
const { storageUsedBytes, limitsFor } = require("./usage.service");
const projectService = require("./project.service");

const KIND = { uploaded: "uploaded", "generated-image": "image", "generated-video": "video" };

/** Public shape of an asset, including short-lived signed links for the file and its thumbnail. */
function toDto(a) {
  return {
    id: String(a._id),
    projectId: String(a.projectId),
    category: a.category,
    kind: KIND[a.category],
    name: a.fileName,
    mimeType: a.mimeType,
    sizeBytes: a.fileSize,
    width: a.width,
    height: a.height,
    aspect: a.aspectRatio,
    duration: a.duration,
    prompt: a.prompt,
    style: a.style,
    analysis: a.analysis,
    isDemo: a.isDemo,
    createdAt: a.createdAt,
    url: storage.getSignedUrl(a.storageKey),
    thumbnailUrl: storage.getSignedUrl(a.thumbnailKey || a.storageKey),
    downloadUrl: storage.getSignedUrl(a.storageKey, { download: true, fileName: a.fileName }),
  };
}

async function findOwned(user, id) {
  const asset = await Asset.findOne({ _id: id, userId: user._id });
  if (!asset) throw E.notFound("That file");
  return asset;
}

async function upload(user, projectId, files) {
  const project = await Project.findOne({ _id: projectId, userId: user._id });
  if (!project) throw E.notFound("That project");
  if (!files?.length) throw E.validation("Choose at least one image to upload.");

  const existing = await Asset.countDocuments({ projectId: project._id, category: "uploaded" });
  if (existing + files.length > env.MAX_ASSETS_PER_PROJECT) {
    throw E.validation(`A project can hold up to ${env.MAX_ASSETS_PER_PROJECT} uploaded images.`);
  }

  // Check everything before storing anything, so a bad file never leaves partial uploads behind.
  const checked = files.map((f) => {
    const type = detectImageType(f.buffer);
    if (!type) throw E.unsupportedType();
    return { file: f, type };
  });
  const incoming = checked.reduce((sum, c) => sum + c.file.size, 0);
  const quota = limitsFor(user).storageMb * 1024 * 1024;
  if ((await storageUsedBytes(user._id)) + incoming > quota) throw E.quota();

  const created = [];
  const storedKeys = [];
  try {
    for (const { file, type } of checked) {
      let meta;
      let thumb;
      try {
        const img = sharp(file.buffer, { failOn: "error" });
        meta = await img.metadata();
        // rotate() applies EXIF orientation. Re-encoding the thumbnail also drops location metadata.
        thumb = await sharp(file.buffer).rotate().resize(480, 480, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      } catch {
        throw E.validation("This image could not be read. Try exporting it again as JPG or PNG.");
      }
      const swap = (meta.orientation || 1) >= 5;
      const width = swap ? meta.height : meta.width;
      const height = swap ? meta.width : meta.height;

      const id = crypto.randomBytes(12).toString("hex");
      const base = `creatify/${user._id}/${projectId}`;
      const storageKey = `${base}/originals/${id}.${type.ext}`;
      const thumbnailKey = `${base}/thumbnails/${id}.webp`;
      await storage.put(storageKey, file.buffer);
      storedKeys.push(storageKey);
      await storage.put(thumbnailKey, thumb);
      storedKeys.push(thumbnailKey);

      created.push(
        await Asset.create({
          userId: user._id,
          projectId: project._id,
          category: "uploaded",
          fileName: safeFileName(file.originalname),
          storageProvider: storage.name,
          storageKey,
          thumbnailKey,
          mimeType: type.mime,
          fileSize: file.size,
          width,
          height,
          aspectRatio: nearestAspect(width, height),
        }),
      );
    }
  } catch (err) {
    await Promise.all(storedKeys.map((k) => storage.remove(k).catch(() => {})));
    await Asset.deleteMany({ _id: { $in: created.map((c) => c._id) } });
    throw err;
  }

  await projectService.recount(project._id);
  return created.map(toDto);
}

async function list(user, q) {
  const filter = { userId: user._id };
  if (q.category) filter.category = q.category;
  if (q.projectId) filter.projectId = q.projectId;
  if (q.search) filter.fileName = { $regex: escapeRegex(q.search), $options: "i" };
  if (q.from || q.to) filter.createdAt = { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) };
  const sort = q.sort === "name" ? { fileName: 1 } : { createdAt: q.sort === "oldest" ? 1 : -1 };
  const [items, total, counts] = await Promise.all([
    Asset.find(filter).sort(sort).skip((q.page - 1) * q.pageSize).limit(q.pageSize),
    Asset.countDocuments(filter),
    Asset.aggregate([{ $match: { userId: user._id } }, { $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const byCategory = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  return {
    items: items.map(toDto),
    total,
    tabCounts: {
      all: counts.reduce((s, c) => s + c.n, 0),
      uploaded: byCategory.uploaded || 0,
      image: byCategory["generated-image"] || 0,
      video: byCategory["generated-video"] || 0,
    },
  };
}

async function removeFiles(asset) {
  await Promise.all([storage.remove(asset.storageKey), storage.remove(asset.thumbnailKey)].map((p) => p.catch(() => {})));
}

async function remove(user, id) {
  const asset = await findOwned(user, id);
  await removeFiles(asset);
  await Asset.deleteOne({ _id: asset._id });
  await projectService.recount(asset.projectId);
}

async function removeMany(user, ids) {
  const assets = await Asset.find({ _id: { $in: ids }, userId: user._id });
  await Promise.all(assets.map(removeFiles));
  await Asset.deleteMany({ _id: { $in: assets.map((a) => a._id) } });
  const projects = [...new Set(assets.map((a) => String(a.projectId)))];
  await Promise.all(projects.map((p) => projectService.recount(p)));
  return assets.length;
}

module.exports = { toDto, findOwned, upload, list, remove, removeMany, removeFiles };
