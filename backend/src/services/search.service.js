const { Asset, Project } = require("../models");
const escapeRegex = require("../utils/escape-regex");

async function search(user, q) {
  const rx = { $regex: escapeRegex(q), $options: "i" };
  const [projects, assets] = await Promise.all([
    Project.find({ userId: user._id, name: rx }).sort({ updatedAt: -1 }).limit(5),
    Asset.find({ userId: user._id, fileName: rx }).sort({ createdAt: -1 }).limit(5),
  ]);
  return {
    projects: projects.map((p) => ({ id: String(p._id), name: p.name })),
    media: assets.map((a) => ({ id: String(a._id), name: a.fileName, projectId: String(a.projectId) })),
  };
}

module.exports = { search };
