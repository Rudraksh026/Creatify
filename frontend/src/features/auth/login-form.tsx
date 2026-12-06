"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyFieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PasswordField } from "./password-field";
import { loginSchema, type LoginValues } from "./schemas";

export function LoginForm() {
  const { login, sessionExpired } = useAuth();
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", remember: true }, mode: "onBlur" });

  // On success the guest gate sends the user to the page they asked for.
  const onSubmit = async (v: LoginValues) => {
    setBanner(null);
    try {
      await login({ email: v.email, password: v.password, rememberMe: v.remember });
    } catch (err) {
      setBanner(applyFieldErrors(err, setError));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1">Welcome back</h1>
        <p className="mt-1 text-body text-ink-muted">Sign in to continue to your projects.</p>
      </div>
      {sessionExpired && !banner && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-small text-warning">
          Your session has expired. Please sign in again.
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" leftIcon={<Mail className="h-4 w-4" />} placeholder="you@company.com" error={errors.email?.message} {...register("email")} />
        <PasswordField label="Password" autoComplete="current-password" placeholder="Your password" error={errors.password?.message} {...register("password")} />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-small text-ink-soft">
            <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--violet-hover))]" {...register("remember")} />
            Remember me
          </label>
          <Link href="/forgot-password" className="text-small font-semibold text-brand-soft hover:underline">
            Forgot password?
          </Link>
        </div>
        {banner && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
            {banner}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="text-center text-small text-ink-muted">
        New to Creatify?{" "}
        <Link href="/register" className="font-semibold text-brand-soft hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
