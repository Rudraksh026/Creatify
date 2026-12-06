const env = require("../config/env");
const generationService = require("../services/generation.service");
const analysisService = require("../services/ai/analysis.service");
const registry = require("../services/ai/registry");
const { ok, page } = require("../utils/respond");
const { ASPECTS, STYLES, VIDEO_STYLES } = require("../validators/common");

exports.options = async (_req, res) => {
  const image = registry.describe("image");
  const video = registry.describe("video");
  const analysis = registry.describe("analysis");
  const demo = image.isMock || video.isMock || analysis.isMock;
  ok(res, {
    providerConnected: env.AI_AUTORUN,
    demoMode: demo,
    providers: { image, video, analysis },
    note: demo ? "Some AI features run in demo mode. Results are placeholders, not AI output." : "AI providers are connected.",
    image: { aspectRatios: ASPECTS, outputs: [1, 2, 3, 4], styles: STYLES },
    video: { aspectRatios: env.AI_VIDEO_ASPECT_LIST, durations: env.AI_VIDEO_DURATION_LIST, styles: VIDEO_STYLES },
  });
};

exports.analyze = async (req, res) => ok(res, { analysis: await analysisService.analyze(req.user, req.body.assetId) });
exports.creative = async (req, res) => ok(res, await analysisService.suggest(req.user, req.body));

const created = (res, { generation, duplicate }) =>
  ok(res, { generation }, duplicate ? "This request was already saved." : "Request saved.", duplicate ? 200 : 201);

exports.createImage = async (req, res) => created(res, await generationService.create(req.user, "image", req.body));
exports.createVideo = async (req, res) => created(res, await generationService.create(req.user, "video", req.body));
exports.status = async (req, res) => ok(res, { generation: await generationService.toDto(await generationService.findOwned(req.user, req.valid.params.id)) });
exports.get = exports.status;
exports.list = async (req, res) => {
  const q = req.valid.query;
  const { items, total } = await generationService.list(req.user, q);
  return page(res, items, { page: q.page, pageSize: q.pageSize, total });
};
exports.cancel = async (req, res) => ok(res, { generation: await generationService.cancel(req.user, req.valid.params.id) }, "Generation cancelled.");
exports.regenerate = async (req, res) => created(res, await generationService.regenerate(req.user, req.valid.params.id, req.body));
