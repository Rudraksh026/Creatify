const env = require("../config/env");
const { Asset, Generation, AnalysisRun } = require("../models");
const { E } = require("../utils/app-error");

const startOfUtcDay = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

function limitsFor(user) {
  const o = user.limitOverrides || {};
  return {
    images: o.dailyImages ?? env.AI_DAILY_IMAGE_LIMIT,
    videos: o.dailyVideos ?? env.AI_DAILY_VIDEO_LIMIT,
    analyses: o.dailyAnalyses ?? env.AI_DAILY_ANALYSIS_LIMIT,
    storageMb: o.storageMb ?? env.MAX_STORAGE_MB_PER_USER,
  };
}

async function storageUsedBytes(userId) {
  const rows = await Asset.aggregate([{ $match: { userId } }, { $group: { _id: null, bytes: { $sum: "$fileSize" } } }]);
  return rows[0]?.bytes ?? 0;
}

async function usedToday(userId, type) {
  // Phase 2 counts generation requests. Phase 3 switches to provider-accepted usage records.
  return Generation.countDocuments({ userId, type, status: { $ne: "cancelled" }, createdAt: { $gte: startOfUtcDay() } });
}

async function getUsage(user) {
  const limits = limitsFor(user);
  const since = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
  const [imagesUsed, videosUsed, analysesUsed, bytes, recent] = await Promise.all([
    usedToday(user._id, "image"),
    usedToday(user._id, "video"),
    AnalysisRun.countDocuments({ userId: user._id, createdAt: { $gte: startOfUtcDay() } }),
    storageUsedBytes(user._id),
    Generation.find({ userId: user._id, status: { $ne: "cancelled" }, createdAt: { $gte: startOfUtcDay(since) } }).select("createdAt type"),
  ]);
  const byDay = {};
  recent.forEach((g) => {
    const key = g.createdAt.toISOString().slice(0, 10);
    byDay[key] = (byDay[key] || 0) + 1;
  });
  const resetsAt = new Date(startOfUtcDay().getTime() + 24 * 60 * 60 * 1000);
  return {
    images: { used: imagesUsed, limit: limits.images },
    videos: { used: videosUsed, limit: limits.videos },
    analyses: { used: analysesUsed, limit: limits.analyses },
    storage: { usedBytes: bytes, limitBytes: limits.storageMb * 1024 * 1024 },
    resetsAt,
    history: Object.entries(byDay).map(([day, count]) => ({ day, count })).sort((a, b) => a.day.localeCompare(b.day)),
  };
}

async function assertWithinDailyLimit(user, type) {
  const limits = limitsFor(user);
  const limit = type === "image" ? limits.images : type === "video" ? limits.videos : limits.analyses;
  const used = type === "analysis" ? await AnalysisRun.countDocuments({ userId: user._id, createdAt: { $gte: startOfUtcDay() } }) : await usedToday(user._id, type);
  if (used >= limit) {
    throw E.limit(`You have used all ${limit} ${type === "analysis" ? "analyses" : `${type} generations`} for today. The limit resets at midnight UTC.`);
  }
}

module.exports = { limitsFor, getUsage, storageUsedBytes, assertWithinDailyLimit };
