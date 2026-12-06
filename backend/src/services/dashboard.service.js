const { Asset, Generation, Project } = require("../models");
const projectService = require("./project.service");
const generationService = require("./generation.service");

async function withProjectNames(gens) {
  const ids = [...new Set(gens.map((g) => String(g.projectId)))];
  const projects = await Project.find({ _id: { $in: ids } }).select("name");
  const names = Object.fromEntries(projects.map((p) => [String(p._id), p.name]));
  return gens.map((g) => ({
    id: String(g._id),
    projectId: String(g.projectId),
    projectName: names[String(g.projectId)],
    type: g.type,
    status: g.status,
    label: generationService.label(g),
    createdAt: g.createdAt,
  }));
}


const { getUsage } = require("./usage.service");

async function stats(user) {
  const uid = user._id;
  const [projects, activeProjects, images, videos, uploads, imageRequests, videoRequests, active, usage] = await Promise.all([
    Project.countDocuments({ userId: uid }),
    Project.countDocuments({ userId: uid, status: "active" }),
    Asset.countDocuments({ userId: uid, category: "generated-image" }),
    Asset.countDocuments({ userId: uid, category: "generated-video" }),
    Asset.countDocuments({ userId: uid, category: "uploaded" }),
    Generation.countDocuments({ userId: uid, type: "image" }),
    Generation.countDocuments({ userId: uid, type: "video" }),
    Generation.countDocuments({ userId: uid, status: { $in: ["pending", "processing"] } }),
    getUsage(user),
  ]);
  return {
    projects,
    activeProjects,
    imagesGenerated: images,
    videosGenerated: videos,
    activeGenerations: active,
    usage: { images: usage.images, videos: usage.videos, resetsAt: usage.resetsAt },
    checklist: { createdProject: projects > 0, uploadedImage: uploads > 0, requestedImage: imageRequests > 0, requestedVideo: videoRequests > 0 },
  };
}

async function activity(user) {
  const [recent, gens] = await Promise.all([
    Project.find({ userId: user._id, status: { $ne: "archived" } }).sort({ updatedAt: -1 }).limit(6),
    Generation.find({ userId: user._id }).sort({ createdAt: -1 }).limit(10),
  ]);
  const thumbs = await projectService.thumbnailMap(recent);
  return {
    recentProjects: recent.map((p) => projectService.toDto(p, thumbs)),
    recentActivity: await withProjectNames(gens),
  };
}

async function projectActivity(user, projectId) {
  const project = await projectService.findOwned(user, projectId);
  const gens = await Generation.find({ userId: user._id, projectId: project._id }).sort({ createdAt: -1 }).limit(50);
  return withProjectNames(gens);
}

module.exports = { stats, activity, projectActivity };
