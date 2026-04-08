"use client";

import { SelectUsers } from "@/components/shared/select-users";
import { useCreateTemplateSubtask } from "@/hooks/task-templates/useCreateTemplateSubtask";
import { useUpdateTemplateSubtask } from "@/hooks/task-templates/useUpdateTemplateSubtask";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import type { TemplateSubtask } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Link2, ListTodo, Pencil, X } from "lucide-react";
import { useState } from "react";
import { TextEditor } from "../text-editor/text-editor";

type AdditionalLink = { description: string; link: string };

type SubtemplateFormProps = {
    open: boolean;
    templateId: string;
    existingSubtask?: TemplateSubtask;
    onClose: () => void;
    onSaved: () => void;
};

export function SubtemplateForm({
    open,
    templateId,
    existingSubtask,
    onClose,
    onSaved,
}: SubtemplateFormProps) {
    const isEditing = !!existingSubtask;
    const { mutateAsync: createSubtask } = useCreateTemplateSubtask();
    const { mutateAsync: updateSubtask } = useUpdateTemplateSubtask();

    const [title, setTitle] = useState(existingSubtask?.title ?? "");
    const [description, setDescription] = useState(
        existingSubtask?.description ?? ""
    );
    const [isUrgent, setIsUrgent] = useState(
        existingSubtask?.isUrgent ?? false
    );
    const [isBillable, setIsBillable] = useState(
        existingSubtask?.isBillable ?? true
    );
    const [estimatedHours, setEstimatedHours] = useState(
        existingSubtask?.estimatedHours ?? ""
    );
    const [assignees, setAssignees] = useState<string[]>(
        existingSubtask?.assignees?.map((a) => a.id) ?? []
    );
    const [additionalLinks, setAdditionalLinks] = useState<AdditionalLink[]>(
        existingSubtask?.additionalLinks ?? []
    );
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleImageUpload(file: File): Promise<string> {
        const result = await uploadFile({
            file,
            type: UPLOAD_TYPES.EDITOR_IMAGE,
        });
        if (!result.readUrl) {
            throw new Error("Upload failed: no URL returned");
        }
        return result.readUrl;
    }

    async function handleSubmit() {
        if (!title.trim()) return;

        const toast = new ToastNotification(
            isEditing ? "update-template-subtask" : "create-template-subtask"
        );

        try {
            setIsSubmitting(true);
            toast.loading(isEditing ? "Updating subtask" : "Adding subtask");

            const linksToSave = additionalLinks.filter(
                (l) => l.link.trim() !== ""
            );

            if (isEditing && existingSubtask) {
                const response = await updateSubtask({
                    templateId,
                    subtaskId: existingSubtask.id,
                    title: title.trim(),
                    description: description || null,
                    isUrgent,
                    isBillable,
                    estimatedHours: estimatedHours || null,
                    assignees,
                    additionalLinks: linksToSave,
                });
                if (!response.success) throw new Error(response.message);
            } else {
                const response = await createSubtask({
                    templateId,
                    title: title.trim(),
                    description: description || null,
                    isUrgent,
                    isBillable,
                    estimatedHours: estimatedHours || null,
                    assignees,
                    additionalLinks: linksToSave,
                });
                if (!response.success) throw new Error(response.message);
            }

            toast.success(
                isEditing
                    ? "Subtask updated successfully!"
                    : "Subtask added successfully!"
            );
            onSaved();
            onClose();
        } catch (error) {
            toast.error(
                isEditing
                    ? "Failed to update subtask"
                    : "Failed to add subtask",
                { description: getErrorMessage(error) }
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent
                className="bg-card/90 border-border/50 p-8 backdrop-blur-xl sm:max-w-3xl"
                onPointerDownOutside={(e) => e.stopPropagation()}
                onInteractOutside={(e) => e.stopPropagation()}
            >
                <DialogHeader className="mb-6">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                            {isEditing ? (
                                <Pencil className="size-5" />
                            ) : (
                                <ListTodo className="size-5" />
                            )}
                        </div>
                        <DialogTitle className="text-xl font-semibold">
                            {isEditing
                                ? "Edit Subtask"
                                : "Add Subtask to Template"}
                        </DialogTitle>
                    </div>
                </DialogHeader>

                <div className="flex flex-col gap-5">
                    {/* Title */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="subtask-title">
                            Title <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="subtask-title"
                            placeholder="Subtask title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </div>

                    {/* Urgency & Billing */}
                    <div className="grid grid-cols-2 gap-6">
                        <div className="flex flex-col gap-2">
                            <Label className="text-sm font-semibold">
                                Urgency
                            </Label>
                            <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-3">
                                <Checkbox
                                    id="subtask-isUrgent"
                                    checked={isUrgent}
                                    onCheckedChange={(checked) =>
                                        setIsUrgent(Boolean(checked))
                                    }
                                />
                                <Label
                                    htmlFor="subtask-isUrgent"
                                    className="text-sm font-medium"
                                >
                                    Mark as Urgent
                                </Label>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label className="text-sm font-semibold">
                                Billing
                            </Label>
                            <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-3">
                                <Checkbox
                                    id="subtask-isBillable"
                                    checked={isBillable}
                                    onCheckedChange={(checked) =>
                                        setIsBillable(Boolean(checked))
                                    }
                                />
                                <Label
                                    htmlFor="subtask-isBillable"
                                    className="text-sm font-medium"
                                >
                                    Billed Task
                                </Label>
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div className="flex flex-col gap-2">
                        <Label>Description</Label>
                        <TextEditor
                            defaultValue={description}
                            onChange={setDescription}
                            onImageUpload={handleImageUpload}
                        />
                    </div>

                    {/* Estimated Hours */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="subtask-hours">Estimated Hours</Label>
                        <Input
                            id="subtask-hours"
                            placeholder="e.g. 2.5"
                            value={estimatedHours}
                            onChange={(e) => setEstimatedHours(e.target.value)}
                            className="w-48"
                        />
                    </div>

                    {/* Assignees */}
                    <div className="flex flex-col gap-2">
                        <Label>Assignees</Label>
                        <SelectUsers
                            onValueChange={setAssignees}
                            defaultValue={assignees}
                        />
                    </div>

                    {/* Additional Links */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <Link2 className="text-muted-foreground size-4" />
                            <Label>Additional Links</Label>
                        </div>

                        {additionalLinks.map((item, index) => (
                            <div key={index} className="flex items-start gap-3">
                                <Input
                                    placeholder="Description"
                                    value={item.description}
                                    onChange={(e) => {
                                        const updated = [...additionalLinks];
                                        updated[index] = {
                                            ...updated[index],
                                            description: e.target.value,
                                        };
                                        setAdditionalLinks(updated);
                                    }}
                                    className="flex-1"
                                />
                                <Input
                                    placeholder="https://example.com"
                                    value={item.link}
                                    onChange={(e) => {
                                        const updated = [...additionalLinks];
                                        updated[index] = {
                                            ...updated[index],
                                            link: e.target.value,
                                        };
                                        setAdditionalLinks(updated);
                                    }}
                                    className="flex-1"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="shrink-0 hover:bg-red-500/10 hover:text-red-500"
                                    onClick={() =>
                                        setAdditionalLinks(
                                            additionalLinks.filter(
                                                (_, i) => i !== index
                                            )
                                        )
                                    }
                                >
                                    <X className="size-4" />
                                </Button>
                            </div>
                        ))}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-fit"
                            onClick={() =>
                                setAdditionalLinks([
                                    ...additionalLinks,
                                    { description: "", link: "" },
                                ])
                            }
                        >
                            + Add Link
                        </Button>
                    </div>
                </div>

                <DialogFooter className="mt-6">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting || !title.trim()}
                    >
                        {isSubmitting
                            ? isEditing
                                ? "Updating..."
                                : "Adding..."
                            : isEditing
                              ? "Update Subtask"
                              : "Add Subtask"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
