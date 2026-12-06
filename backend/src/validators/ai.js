const { z, objectId, STYLES, VIDEO_STYLES } = require("./common");

const short = (n) => z.string().trim().max(n).optional();

exports.analyze = z.object({ assetId: objectId });

exports.creative = z.object({
  assetId: objectId,
  style: z.enum([...STYLES, ...VIDEO_STYLES]).optional(),
  audience: short(120),
  theme: short(120),
  environment: short(120),
  objective: short(200),
  outputType: z.enum(["image", "video", "both"]).default("image"),
});

exports.editAnalysis = z
  .object({
    category: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().max(400).optional(),
    characteristics: z.string().trim().max(300).optional(),
    colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(5).optional(),
    suggestedStyles: z.array(z.enum(STYLES)).max(3).optional(),
  })
  .strict();
