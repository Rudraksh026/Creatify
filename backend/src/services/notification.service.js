const { Notification } = require("../models");
const { E } = require("../utils/app-error");

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

const dto = (n) => ({ id: String(n._id), type: n.type, message: n.message, target: n.target?.kind ? n.target : undefined, read: !!n.readAt, createdAt: n.createdAt });

async function createNotification(userId, type, message, target) {
  return Notification.create({ userId, type, message, target, expiresAt: new Date(Date.now() + THIRTY_DAYS) });
}

async function list(user) {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: user._id }).sort({ createdAt: -1 }).limit(20),
    Notification.countDocuments({ userId: user._id, readAt: null }),
  ]);
  return { items: items.map(dto), unread };
}

async function markRead(user, id) {
  const n = await Notification.findOneAndUpdate({ _id: id, userId: user._id }, { $set: { readAt: new Date() } }, { returnDocument: "after" });
  if (!n) throw E.notFound("That notification");
  return dto(n);
}

async function markAllRead(user) {
  await Notification.updateMany({ userId: user._id, readAt: null }, { $set: { readAt: new Date() } });
}

module.exports = { createNotification, list, markRead, markAllRead };
