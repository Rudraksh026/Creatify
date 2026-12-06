const { z, password, email } = require("./common");

exports.register = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    email,
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

exports.login = z.object({ email, password: z.string().min(1, "Enter your password").max(128), rememberMe: z.boolean().optional().default(false) });
exports.forgot = z.object({ email });
exports.reset = z
  .object({ token: z.string().min(20).max(200), password, confirmPassword: z.string().min(1) })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
