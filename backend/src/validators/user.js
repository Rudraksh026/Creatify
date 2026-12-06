const { z, password, ASPECTS, STYLES } = require("./common");

exports.updateProfile = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80).optional(),
    preferences: z
      .object({
        defaultStyle: z.enum(STYLES).optional(),
        defaultAspect: z.enum(ASPECTS).optional(),
        notifyComplete: z.boolean().optional(),
        notifyFailure: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

exports.changePassword = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: password, confirmPassword: z.string().min(1) })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

exports.deleteAccount = z.object({ confirmation: z.literal("DELETE", { error: "Type DELETE to confirm" }) });
