const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

// Written when a provider accepts a generation (Phase 3). Daily limits in Phase 2 count Generation records.
const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  generationId: { type: Schema.Types.ObjectId, ref: "Generation", required: true, unique: true },
  kind: { type: String, enum: ["image", "video", "analysis"], required: true },
  provider: String,
  model: String,
  creditsUsed: { type: Number, default: 0 },
  estimatedCost: Number,
  day: { type: String, required: true },
});
schema.index({ userId: 1, day: 1, kind: 1 });
schema.plugin(plugin);
module.exports = model("UsageRecord", schema);
