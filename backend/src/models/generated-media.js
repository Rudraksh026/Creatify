const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

// Created by workers in Phase 3 and 4. Defined now so the data model is complete.
const schema = new Schema({
  generationId: { type: Schema.Types.ObjectId, ref: "Generation", required: true, index: true },
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  assetId: { type: Schema.Types.ObjectId, ref: "Asset", required: true },
  mediaType: { type: String, enum: ["image", "video"], required: true },
  aspectRatio: String,
  format: String,
});
schema.plugin(plugin);
module.exports = model("GeneratedMedia", schema);
