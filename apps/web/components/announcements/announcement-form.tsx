"use client";

import { RichTextEditor } from "@/components/rich-description";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Switch } from "@gloo-work-portal/ui/components/switch";
import { Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

export type AnnouncementFormData = {
    title: string;
    content: string;
    requireReAck?: boolean;
};

type AnnouncementFormProps = {
    mode: "create" | "edit";
    defaultValues?: AnnouncementFormData;
    onSubmit: (data: AnnouncementFormData) => void;
    isSubmitting: boolean;
    submitLabel: string;
    canRequireReAck?: boolean;
};

async function handleImageUpload(file: File): Promise<string> {
    const result = await uploadFile({
        file,
        type: UPLOAD_TYPES.EDITOR_IMAGE,
    });

    if (!result.readUrl) {
        throw new Error("Image upload did not return a readable URL.");
    }

    return result.readUrl;
}

export function AnnouncementForm({
    mode,
    defaultValues,
    onSubmit,
    isSubmitting,
    submitLabel,
    canRequireReAck = false,
}: AnnouncementFormProps) {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<AnnouncementFormData>({
        defaultValues: defaultValues ?? {
            title: "",
            content: "",
            requireReAck: false,
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex items-center justify-end">
                <Button type="submit" disabled={isSubmitting}>
                    <Save className="mr-2 h-4 w-4" />
                    {isSubmitting ? "Saving..." : submitLabel}
                </Button>
            </div>

            <div className="flex flex-col gap-2">
                <Label htmlFor="title">
                    Title <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="title"
                    placeholder="e.g. New office hours starting next week"
                    {...register("title", {
                        required: "Title is required",
                        maxLength: { value: 200, message: "Title too long" },
                    })}
                />
                {errors.title && (
                    <p className="text-sm text-red-500">
                        {errors.title.message}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <Label>
                    Content <span className="text-red-500">*</span>
                </Label>
                <Controller
                    name="content"
                    control={control}
                    rules={{ required: "Content is required" }}
                    render={({ field }) => (
                        <RichTextEditor
                            value={field.value}
                            onChange={field.onChange}
                            enableImageUpload
                            enableTables
                            onImageUpload={handleImageUpload}
                        />
                    )}
                />
                {errors.content && (
                    <p className="text-sm text-red-500">
                        {errors.content.message}
                    </p>
                )}
            </div>

            {mode === "edit" && canRequireReAck && (
                <div className="bg-muted/40 flex flex-col gap-2 rounded-lg border p-4">
                    <Controller
                        name="requireReAck"
                        control={control}
                        render={({ field }) => (
                            <div className="flex items-start gap-3">
                                <Switch
                                    checked={field.value ?? false}
                                    onCheckedChange={field.onChange}
                                    id="requireReAck"
                                />
                                <div className="flex flex-col gap-1">
                                    <Label
                                        htmlFor="requireReAck"
                                        className="cursor-pointer"
                                    >
                                        Require re-acknowledgement
                                    </Label>
                                    <p className="text-muted-foreground text-xs">
                                        All previous acknowledgements will be
                                        cleared and every non-creator user will
                                        need to acknowledge again.
                                    </p>
                                </div>
                            </div>
                        )}
                    />
                </div>
            )}
        </form>
    );
}
