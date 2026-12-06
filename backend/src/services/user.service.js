const bcrypt = require("bcryptjs");
const env = require("../config/env");
const { User, Session, Asset, Generation, Project, Notification } = require("../models");
const { E } = require("../utils/app-error");
const storage = require("./storage");

const toDto = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  status: u.status,
  preferences: {
    defaultStyle: u.preferences?.defaultStyle ?? "Modern Commercial",
    defaultAspect: u.preferences?.defaultAspect ?? "1:1",
    notifyComplete: u.preferences?.notifyComplete ?? true,
    notifyFailure: u.preferences?.notifyFailure ?? true,
  },
  createdAt: u.createdAt,
});

async function updateProfile(user, patch) {
  if (patch.name) user.name = patch.name;
  if (patch.preferences) Object.entries(patch.preferences).forEach(([k, v]) => user.set(`preferences.${k}`, v));
  await user.save();
  return toDto(user);
}

async function changePassword(user, { currentPassword, newPassword }, keepFamilyId) {
  const full = await User.findById(user._id).select("+passwordHash");
  if (!(await bcrypt.compare(currentPassword, full.passwordHash))) {
    throw E.validation("Please check the highlighted fields.", { currentPassword: "Your current password is not correct" });
  }
  full.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_COST);
  await full.save();
  const filter = { userId: user._id, revokedAt: null };
  if (keepFamilyId) filter.familyId = { $ne: keepFamilyId };
  await Session.updateMany(filter, { $set: { revokedAt: new Date() } });
}

async function deleteAccount(user) {
  await storage.removePrefix(`creatify/${user._id}`).catch(() => {});
  await Promise.all([
    Asset.deleteMany({ userId: user._id }),
    Generation.deleteMany({ userId: user._id }),
    Project.deleteMany({ userId: user._id }),
    Notification.deleteMany({ userId: user._id }),
    Session.deleteMany({ userId: user._id }),
  ]);
  await User.deleteOne({ _id: user._id });
}

module.exports = { toDto, updateProfile, changePassword, deleteAccount };
