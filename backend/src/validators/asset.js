const { z, objectId, pagination } = require("./common");

exports.upload = z.object({ projectId: objectId });

exports.list = z.object({
  ...pagination,
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
  category: z.enum(["uploaded", "generated-image", "generated-video"]).optional(),
  projectId: objectId.optional(),
  search: z.string().trim().max(80).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
});
