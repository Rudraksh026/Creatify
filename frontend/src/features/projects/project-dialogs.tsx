"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useProjectMutations } from "@/hooks/queries";
import { applyFieldErrors } from "@/lib/api";

const createSchema = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters").max(80, "Use 80 characters or fewer"),
  description: z.string().max(500, "Use 500 characters or fewer"),
  productName: z.string().max(80, "Use 80 characters or fewer"),
});
type CreateValues = z.infer<typeof createSchema>;

export function CreateProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const { create } = useProjectMutations();
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { name: "", description: "", productName: "" } });

  useEffect(() => {
    if (!open) {
      reset();
      setBanner(null);
    }
  }, [open, reset]);

  const onSubmit = async (v: CreateValues) => {
    setBanner(null);
    try {
      const p = await create.mutateAsync(v);
      toast({ title: "Project created", description: p.name });
      onClose();
      router.push(`/projects/${p.id}`);
    } catch (err) {
      setBanner(applyFieldErrors(err, setError));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create project" description="A project keeps one product's photos, images, and videos together.">
      <form id="create-project" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 px-5 py-5">
        <Input label="Project name" required placeholder="Amber Glow Serum" data-autofocus error={errors.name?.message} {...register("name")} />
        <Input label="Product name" placeholder="Optional" hint="The product shown in your photos." error={errors.productName?.message} {...register("productName")} />
        <Textarea label="Description" placeholder="Optional. What is this campaign for?" maxLength={500} value={watch("description")} error={errors.description?.message} {...register("description")} />
        {banner && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-small text-danger">
            {banner}
          </p>
        )}
      </form>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="create-project" loading={create.isPending}>
          Create project
        </Button>
      </div>
    </Modal>
  );
}

const renameSchema = z.object({ name: z.string().trim().min(3, "Use at least 3 characters").max(80, "Use 80 characters or fewer") });

export function RenameProjectDialog({ open, onClose, projectId, currentName }: { open: boolean; onClose: () => void; projectId: string; currentName: string }) {
  const { toast } = useToast();
  const { update } = useProjectMutations();
  const [banner, setBanner] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<{ name: string }>({ resolver: zodResolver(renameSchema), defaultValues: { name: currentName } });

  useEffect(() => {
    if (open) reset({ name: currentName });
  }, [open, currentName, reset]);

  const onSubmit = async (v: { name: string }) => {
    setBanner(null);
    try {
      await update.mutateAsync({ id: projectId, name: v.name });
      toast({ title: "Project renamed", description: v.name });
      onClose();
    } catch (err) {
      setBanner(applyFieldErrors(err, setError));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Rename project" size="sm">
      <form id="rename-project" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3 px-5 py-5">
        <Input label="Project name" data-autofocus error={errors.name?.message} {...register("name")} />
        {banner && <p role="alert" className="text-small text-danger">{banner}</p>}
      </form>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="rename-project" loading={update.isPending}>
          Save name
        </Button>
      </div>
    </Modal>
  );
}
