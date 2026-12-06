const assetService = require("../services/asset.service");
const projectService = require("../services/project.service");
const analysisService = require("../services/ai/analysis.service");
const { ok, page } = require("../utils/respond");

exports.upload = async (req, res) => {
  const items = await assetService.upload(req.user, req.body.projectId, req.files);
  return ok(res, { items }, items.length === 1 ? "Image uploaded." : `${items.length} images uploaded.`, 201);
};
exports.list = async (req, res) => {
  const q = req.valid.query;
  const { items, total, tabCounts } = await assetService.list(req.user, q);
  res.json({ success: true, message: "OK", data: { items, page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)), tabCounts } });
};
exports.listForProject = async (req, res) => {
  await projectService.findOwned(req.user, req.valid.params.id);
  const { items, total } = await assetService.list(req.user, { projectId: req.valid.params.id, page: 1, pageSize: 100, sort: "newest" });
  return page(res, items, { page: 1, pageSize: 100, total });
};
exports.get = async (req, res) => ok(res, { asset: assetService.toDto(await assetService.findOwned(req.user, req.valid.params.id)) });
exports.remove = async (req, res) => {
  await assetService.remove(req.user, req.valid.params.id);
  return ok(res, null, "File deleted.");
};
exports.removeMany = async (req, res) => ok(res, { deleted: await assetService.removeMany(req.user, req.body.ids) }, "Files deleted.");

exports.editAnalysis = async (req, res) => ok(res, { analysis: await analysisService.edit(req.user, req.valid.params.id, req.body) }, "Analysis saved.");
