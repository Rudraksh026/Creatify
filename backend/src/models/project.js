const { Schema, model } = require("mongoose");
const plugin = require("./_plugin");

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
  description: { type: String, default: "", maxlength: 500 },
  productName: { type: String, default: "", maxlength: 80 },
  status: { type: String, enum: ["draft", "active", "completed", "archived"], default: "draft" },
  thumbnailAssetId: { type: Schema.Types.ObjectId, ref: "Asset" },
  counts: {
    assets: { type: Number, default: 0 },
    images: { type: Number, default: 0 },
    videos: { type: Number, default: 0 },
  },
});
schema.index({ userId: 1, updatedAt: -1 });
schema.index({ userId: 1, status: 1 });
schema.plugin(plugin);
module.exports = model("Project", schema);
