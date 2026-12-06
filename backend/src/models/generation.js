const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
  sourceAssetId: { type: Schema.Types.ObjectId, ref: "Asset", required: true },
  type: { type: String, enum: ["image", "video"], required: true },
  parentGenerationId: { type: Schema.Types.ObjectId, ref: "Generation" },
  requestKey: { type: String, required: true },
  prompt: { type: String, required: true, maxlength: 1500 },
  negativePrompt: String,
  style: { type: String, required: true },
  settings: {
    aspectRatio: { type: String, enum: ["1:1", "4:5", "9:16", "16:9"], required: true },
    outputs: Number,
    duration: Number,
  },
  // Phase 2 records requests only. Providers are attached in Phase 3.
  provider: { type: String, default: "none" },
  model: String,
  providerTaskId: String,
  status: { type: String, enum: ["pending", "processing", "completed", "failed", "cancelled"], default: "pending" },
  stage: String,
  progress: Number,
  attempts: { type: Number, default: 0 },
  errorClass: String,
  errorMessage: String,
  errorDetail: String,
  isDemo: { type: Boolean, default: false },
  startedAt: Date,
  completedAt: Date,
});
schema.index({ userId: 1, requestKey: 1 }, { unique: true });
schema.index({ userId: 1, createdAt: -1 });
schema.index({ status: 1, updatedAt: 1 });
schema.plugin(plugin);
module.exports = model("Generation", schema);
