"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Gauge, Lock, LogOut, Settings2, ShieldAlert, User as UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { ASPECTS, IMAGE_STYLES } from "@/data/options";
import { PasswordField, PasswordStrength } from "@/features/auth/password-field";
import { changePasswordSchema, profileSchema, type ChangePasswordValues, type ProfileValues } from "@/features/auth/schemas";
import { useAccountMutations, useUsage } from "@/hooks/queries";
import { applyFieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { AspectRatio } from "@/types";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "account", label: "Account", icon: ShieldAlert },
  { id: "password", label: "Password", icon: Lock },
  { id: "usage", label: "Usage", icon: Gauge },
  { id: "preferences", label: "Preferences", icon: Settings2 },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

function ProfileSection() {
  const { user } = useAuth();
  const { updateProfile } = useAccountMutations();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    setError,
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { name: user?.name ?? "" } });
  if (!user) return null;
  return (
    <Card>
      <CardHeader title="Profile" />
      <form
        noValidate
        onSubmit={handleSubmit(async (v) => {
          try {
            await updateProfile.mutateAsync({ name: v.name.trim() });
            reset({ name: v.name.trim() });
            toast({ title: "Profile saved" });
          } catch (err) {
            const msg = applyFieldErrors(err, setError);
            if (msg) toast({ title: "Could not save", description: msg, tone: "error" });
          }
        })}
        className="space-y-5 p-5"
      >
        <div className="flex items-center gap-4">
          <Avatar name={user.name} size="lg" />
          <p className="text-small text-ink-muted">Profile pictures are not available yet.</p>
        </div>
        <Input label="Name" error={errors.name?.message} {...register("name")} />
        <Input label="Email" value={user.email} disabled readOnly hint="Changing email is not supported yet." />
        <Button type="submit" disabled={!isDirty} loading={updateProfile.isPending}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}

function AccountSection() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { deleteAccount } = useAccountMutations();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  if (!user) return null;

  const signOut = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Account" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 p-5 text-body">
          <dt className="text-ink-muted">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-ink-muted">Role</dt>
          <dd className="capitalize">{user.role}</dd>
          <dt className="text-ink-muted">Member since</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </dl>
        <div className="border-t border-line p-5">
          <Button variant="secondary" leftIcon={<LogOut className="h-4 w-4" />} onClick={signOut}>
            Sign out
          </Button>
        </div>
      </Card>
      <Card className="border-danger/40">
        <CardHeader title="Danger zone" description="Deleting your account removes your projects, images, and videos permanently." />
        <div className="p-5">
          <Button variant="danger" onClick={() => setConfirm(true)}>
            Delete account
          </Button>
        </div>
      </Card>
      <Modal
        open={confirm}
        onClose={() => {
          setConfirm(false);
          setTyped("");
        }}
        title="Delete your account?"
        description="This permanently deletes your account, projects, and files. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              disabled={typed !== "DELETE"}
              loading={deleteAccount.isPending}
              onClick={() =>
                deleteAccount.mutate(undefined, {
                  onSuccess: async () => {
                    await logout();
                    toast({ title: "Account deleted" });
                    router.replace("/login");
                  },
                  onError: (e) => toast({ title: "Could not delete", description: e.message, tone: "error" }),
                })
              }
            >
              Delete account
            </Button>
          </>
        }
      >
        <div className="px-5 py-4">
          <Input label="Type DELETE to confirm" value={typed} onChange={(e) => setTyped(e.target.value)} data-autofocus autoComplete="off" />
        </div>
      </Modal>
    </div>
  );
}

function PasswordSection() {
  const { toast } = useToast();
  const { changePassword } = useAccountMutations();
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema), defaultValues: { current: "", password: "", confirm: "" }, mode: "onBlur" });
  return (
    <Card>
      <CardHeader title="Password" description="Changing your password signs out your other devices." />
      <form
        noValidate
        onSubmit={handleSubmit(async (v) => {
          setBanner(null);
          try {
            await changePassword.mutateAsync({ currentPassword: v.current, newPassword: v.password, confirmPassword: v.confirm });
            toast({ title: "Password updated", description: "Your other devices were signed out." });
            reset();
          } catch (err) {
            setBanner(applyFieldErrors(err, setError, { currentPassword: "current", newPassword: "password", confirmPassword: "confirm" }));
          }
        })}
        className="max-w-md space-y-4 p-5"
      >
        <PasswordField label="Current password" autoComplete="current-password" error={errors.current?.message} {...register("current")} />
        <div className="space-y-2">
          <PasswordField label="New password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          <PasswordStrength value={watch("password")} />
        </div>
        <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
        {banner && <p role="alert" className="text-small text-danger">{banner}</p>}
        <Button type="submit" loading={changePassword.isPending}>
          Update password
        </Button>
      </form>
    </Card>
  );
}

function Meter({ label, used, limit, text }: { label: string; used: number; limit: number; text: string }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-small">
        <span className="font-semibold">{label}</span>
        <span className="text-ink-muted">{text}</span>
      </div>
      <Progress value={Math.min(100, (used / Math.max(1, limit)) * 100)} label={label} />
    </div>
  );
}

function UsageSection() {
  const { data, isLoading, isError, error } = useUsage();
  return (
    <Card>
      <CardHeader title="Usage" description="Your daily generation limits and storage." />
      <div className="space-y-5 p-5">
        {isLoading && <Skeleton className="h-32" />}
        {isError && <p className="text-small text-danger">{error.message}</p>}
        {data && (
          <>
            <Meter label="Daily images" used={data.images.used} limit={data.images.limit} text={`${data.images.used} of ${data.images.limit} used`} />
            <Meter label="Daily videos" used={data.videos.used} limit={data.videos.limit} text={`${data.videos.used} of ${data.videos.limit} used`} />
            <Meter label="Daily analyses" used={data.analyses.used} limit={data.analyses.limit} text={`${data.analyses.used} of ${data.analyses.limit} used`} />
            <Meter label="Storage" used={data.storage.usedBytes} limit={data.storage.limitBytes} text={`${formatBytes(data.storage.usedBytes)} of ${formatBytes(data.storage.limitBytes)}`} />
            <p className="text-small text-ink-muted">Daily limits reset at {new Date(data.resetsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (midnight UTC). Requests that are cancelled do not count.</p>
          </>
        )}
      </div>
    </Card>
  );
}

function PreferencesSection() {
  const { user } = useAuth();
  const { updateProfile } = useAccountMutations();
  const { toast } = useToast();
  if (!user) return null;
  const prefs = user.preferences;
  const set = (patch: Partial<typeof prefs>) =>
    updateProfile.mutate({ preferences: patch }, { onSuccess: () => toast({ title: "Preference saved" }), onError: (e) => toast({ title: "Could not save", description: e.message, tone: "error" }) });
  return (
    <Card>
      <CardHeader title="Preferences" description="Defaults for new studio sessions." />
      <div className="divide-y divide-line px-5">
        <div className="grid gap-4 py-5 sm:grid-cols-2">
          <Select label="Default style" value={prefs.defaultStyle} onChange={(e) => set({ defaultStyle: e.target.value })}>
            {IMAGE_STYLES.map((s) => (
              <option key={s.name}>{s.name}</option>
            ))}
          </Select>
          <Select label="Default aspect ratio" value={prefs.defaultAspect} onChange={(e) => set({ defaultAspect: e.target.value as AspectRatio })}>
            {ASPECTS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.value} · {a.use}
              </option>
            ))}
          </Select>
        </div>
        <Switch label="Notify me when a generation finishes" checked={prefs.notifyComplete} onChange={(v) => set({ notifyComplete: v })} />
        <Switch label="Notify me when a generation fails" checked={prefs.notifyFailure} onChange={(v) => set({ notifyFailure: v })} />
      </div>
    </Card>
  );
}

export function SettingsView() {
  const [section, setSection] = useState<SectionId>("profile");
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, account, and defaults." />
      <div className="grid gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="scroll-y flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setSection(id)} aria-current={section === id ? "page" : undefined} className={cn("flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-left text-[14px] font-semibold transition-colors", section === id ? "bg-elevated text-ink" : "text-ink-muted hover:bg-elevated/60 hover:text-ink")}>
              <Icon className={cn("h-4 w-4", section === id && "text-brand-soft")} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          {section === "profile" && <ProfileSection />}
          {section === "account" && <AccountSection />}
          {section === "password" && <PasswordSection />}
          {section === "usage" && <UsageSection />}
          {section === "preferences" && <PreferencesSection />}
        </div>
      </div>
    </>
  );
}
