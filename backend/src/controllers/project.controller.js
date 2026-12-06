const projectService = require("../services/project.service");
const dashboardService = require("../services/dashboard.service");
const { ok, page } = require("../utils/respond");

exports.create = async (req, res) => {
  const p = await projectService.create(req.user, req.body);
  return ok(res, { project: await projectService.getDto(req.user, p._id) }, "Project created.", 201);
};
exports.list = async (req, res) => {
  const q = req.valid.query;
  const { items, total } = await projectService.list(req.user, q);
  return page(res, items, { page: q.page, pageSize: q.pageSize, total });
};
exports.get = async (req, res) => ok(res, { project: await projectService.getDto(req.user, req.valid.params.id) });
exports.update = async (req, res) => ok(res, { project: await projectService.update(req.user, req.valid.params.id, req.body) }, "Project updated.");
exports.remove = async (req, res) => ok(res, await projectService.remove(req.user, req.valid.params.id), "Project deleted.");
exports.activity = async (req, res) => ok(res, { items: await dashboardService.projectActivity(req.user, req.valid.params.id) });
