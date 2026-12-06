import { api } from "@/lib/api";

export const authService = {
  forgotPassword: (email: string) => api.public<null>("/auth/forgot-password", { email }),
  resetPassword: (v: { token: string; password: string; confirmPassword: string }) => api.public<null>("/auth/reset-password", v),
};
