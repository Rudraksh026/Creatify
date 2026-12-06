const { z } = require("zod");

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const idParam = z.object({ id: objectId });

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(12),
};

const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use 128 characters or fewer")
  .regex(/[A-Z]/, "Add an upper case letter")
  .regex(/[a-z]/, "Add a lower case letter")
  .regex(/[0-9]/, "Add a number");

const email = z.string().trim().toLowerCase().min(1, "Enter your email address").max(254).email("Enter a valid email address");

const ASPECTS = ["1:1", "4:5", "9:16", "16:9"];
const STYLES = ["Luxury and Premium", "Minimalist", "Cinematic", "Lifestyle", "Studio Photography", "Modern Commercial", "Festive Advertising"];
const VIDEO_STYLES = [
  "Cinematic Product Reveal",
  "Luxury Brand Commercial",
  "Slow Motion Product Showcase",
  "Rotating Product Display",
  "Lifestyle Advertisement",
  "Studio Product Presentation",
];

module.exports = { z, objectId, idParam, pagination, password, email, ASPECTS, STYLES, VIDEO_STYLES };
