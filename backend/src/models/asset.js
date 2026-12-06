const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
  category: { type: String, enum: ["uploaded", "generated-image", "generated-video"], required: true },
  fileName: { type: String, required: true },
  storageProvider: { type: String, required: true },
  storageKey: { type: String, required: true },
  thumbnailKey: String,
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  width: Number,
  height: Number,
  aspectRatio: { type: String, default: "1:1" },
  duration: Number,
  analysis: Schema.Types.Mixed,
  generationId: { type: Schema.Types.ObjectId, ref: "Generation" },
  prompt: String,
  style: String,
  isDemo: { type: Boolean, default: false },
  deletedAt: Date,
});
schema.index({ userId: 1, createdAt: -1 });
schema.index({ userId: 1, category: 1, createdAt: -1 });
schema.plugin(plugin);
module.exports = model("Asset", schema);
