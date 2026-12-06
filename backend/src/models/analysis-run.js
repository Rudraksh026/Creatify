const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

// One row per product analysis or prompt suggestion. Used for the daily analysis limit.
const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  assetId: { type: Schema.Types.ObjectId, ref: "Asset", required: true },
  kind: { type: String, enum: ["analysis", "creative"], required: true },
  provider: String,
  model: String,
  cost: Number,
  day: { type: String, required: true },
});
schema.index({ userId: 1, day: 1 });
schema.plugin(plugin);
module.exports = model("AnalysisRun", schema);
