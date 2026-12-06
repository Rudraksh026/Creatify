const { z, pagination } = require("./common");

const status = z.enum(["draft", "active", "completed", "archived"]);

exports.create = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters").max(80, "Use 80 characters or fewer"),
  description: z.string().trim().max(500, "Use 500 characters or fewer").optional().default(""),
  productName: z.string().trim().max(80, "Use 80 characters or fewer").optional().default(""),
});

exports.update = z
  .object({
    name: z.string().trim().min(3, "Use at least 3 characters").max(80).optional(),
    description: z.string().trim().max(500).optional(),
    productName: z.string().trim().max(80).optional(),
    status: status.optional(),
  })
  .strict();

exports.list = z.object({
  ...pagination,
  search: z.string().trim().max(80).optional(),
  status: status.optional(),
  sort: z.enum(["updated", "name", "created"]).default("updated"),
});
