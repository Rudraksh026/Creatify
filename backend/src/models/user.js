const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user", index: true },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  suspendedReason: String,
  preferences: {
    defaultStyle: { type: String, default: "Modern Commercial" },
    defaultAspect: { type: String, enum: ["1:1", "4:5", "9:16", "16:9"], default: "1:1" },
    notifyComplete: { type: Boolean, default: true },
    notifyFailure: { type: Boolean, default: true },
  },
  limitOverrides: { dailyImages: Number, dailyVideos: Number, dailyAnalyses: Number, storageMb: Number },
  passwordReset: { type: { tokenHash: String, expiresAt: Date, usedAt: Date }, select: false },
  lastActiveAt: Date,
});
schema.plugin(plugin);
module.exports = model("User", schema);
