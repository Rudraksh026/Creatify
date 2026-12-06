const env = require("../config/env");
const { z, objectId, pagination, ASPECTS, STYLES, VIDEO_STYLES } = require("./common");

const base = {
  projectId: objectId,
  assetId: objectId,
  prompt: z.string().trim().min(1, "Describe what you want").max(1500, "Use 1,500 characters or fewer"),
  negativePrompt: z.string().trim().max(500).optional(),
  requestKey: z.string().min(8).max(80).regex(/^[\w-]+$/, "Invalid request key"),
};

exports.image = z.object({
  ...base,
  style: z.enum(STYLES),
  aspectRatio: z.enum(ASPECTS),
  outputs: z.coerce.number().int().min(1).max(4).default(2),
});

exports.video = z.object({
  ...base,
  style: z.enum(VIDEO_STYLES),
  aspectRatio: z.enum(env.AI_VIDEO_ASPECT_LIST, { error: `Choose one of: ${env.AI_VIDEO_ASPECT_LIST.join(", ")}` }),
  duration: z.coerce.number().int().refine((d) => env.AI_VIDEO_DURATION_LIST.includes(d), `Choose one of: ${env.AI_VIDEO_DURATION_LIST.join(", ")} seconds`),
});

exports.regenerate = z.object({
  requestKey: base.requestKey,
  prompt: base.prompt.optional(),
  aspectRatio: z.enum(ASPECTS).optional(),
  outputs: z.coerce.number().int().min(1).max(4).optional(),
  duration: z.coerce.number().int().optional(),
});

exports.list = z.object({
  ...pagination,
  status: z.enum(["active", "pending", "processing", "completed", "failed", "cancelled"]).optional(),
  type: z.enum(["image", "video"]).optional(),
  projectId: objectId.optional(),
});
