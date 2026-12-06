"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyFieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PasswordField, PasswordStrength } from "./password-field";
import { registerSchema, type RegisterValues } from "./schemas";

export function RegisterForm() {
  const { register: signUp } = useAuth();
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", password: "", confirm: "", terms: false }, mode: "onBlur" });

  const onSubmit = async (v: RegisterValues) => {
    setBanner(null);
    try {
      await signUp({ name: v.name, email: v.email, password: v.password, confirmPassword: v.confirm });
    } catch (err) {
      setBanner(applyFieldErrors(err, setError, { confirmPassword: "confirm" }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1">Create your account</h1>
        <p className="mt-1 text-body text-ink-muted">Start turning product photos into ads.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input label="Name" autoComplete="name" leftIcon={<User className="h-4 w-4" />} placeholder="Your name" error={errors.name?.message} {...register("name")} />
        <Input label="Email" type="email" autoComplete="email" leftIcon={<Mail className="h-4 w-4" />} placeholder="you@company.com" error={errors.email?.message} {...register("email")} />
        <div className="space-y-2">
          <PasswordField label="Password" autoComplete="new-password" placeholder="Create a password" error={errors.password?.message} {...register("password")} />
          <PasswordStrength value={watch("password")} />
        </div>
        <PasswordField label="Confirm password" autoComplete="new-password" placeholder="Repeat your password" error={errors.confirm?.message} {...register("confirm")} />
        <div>
          <label className="flex items-start gap-2 text-small text-ink-soft">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[rgb(var(--violet-hover))]" {...register("terms")} />
            <span>I accept the terms of service and privacy policy.</span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-caption text-danger">
              {errors.terms.message}
            </p>
          )}
        </div>
        {banner && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
            {banner}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="text-center text-small text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-soft hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
