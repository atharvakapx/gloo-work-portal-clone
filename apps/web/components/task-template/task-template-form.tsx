import { AdditionalLinks } from "@/components/leads/additional-links";
import { SelectClient } from "@/components/shared/select-client";
import { SelectUsers } from "@/components/shared/select-users";
import { useTaskTemplateCategories } from "@/hooks/task-template-categories/useTaskTemplateCategories";
import type { TaskTemplate } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useFormContext } from "react-hook-form";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { TextEditor } from "../text-editor/text-editor";
import {
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
} from "../ui/glass";
import { TemplateSubtaskSelect } from "./template-subtask-select";

type TaskTemplateFormProps = {
    defaultData?: TaskTemplate;
};

export function TaskTemplateForm({ defaultData }: TaskTemplateFormProps) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
    } = useFormContext();

    const { data: categoriesData } = useTaskTemplateCategories(
        { limit: "500" },
        true
    );

    const categoryOptions = (categoriesData?.taskTemplateCategories ?? []).map(
        (cat) => ({
            value: cat.id,
            label: cat.name,
        })
    );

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

    return (
        <div className="flex flex-col gap-6">
            {/* Basic Information */}
            <GlassFormSection
                title="Basic Information"
                description="Set the basic information for this template"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="Template Name"
                        placeholder="Enter template name"
                        defaultValue={defaultData?.name}
                        register={register}
                        error={errors.name?.message as string}
                        name="name"
                        required
                    />

                    <GlassSelectField
                        name="categoryId"
                        label="Category"
                        required
                        placeholder="Select a category"
                        control={control}
                        error={errors.categoryId?.message as string}
                        options={categoryOptions}
                    />
                </div>

                <div className="mt-6">
                    <SelectClient
                        defaultData={
                            defaultData?.client
                                ? {
                                      id: defaultData.client.id,
                                      name: defaultData.client.name ?? "",
                                  }
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>

            {/* Description */}
            <GlassFormSection
                title="Description"
                description="Add a description for this template (optional)"
            >
                <Label className="mb-2" htmlFor="description">
                    Description
                </Label>

                <TextEditor
                    defaultValue={defaultData?.description ?? ""}
                    onChange={(value) => setValue("description", value)}
                    onImageUpload={handleImageUpload}
                />
            </GlassFormSection>

            {/* Estimated Duration */}
            <GlassFormSection
                title="Estimated Duration"
                description="Set the estimated duration for tasks created from this template (optional)"
            >
                <GlassInputField
                    label="Estimated Hours"
                    placeholder="e.g. 2.5"
                    defaultValue={defaultData?.estimatedHours ?? undefined}
                    register={register}
                    error={errors.estimatedHours?.message as string}
                    name="estimatedHours"
                />
            </GlassFormSection>

            {/* Assignees */}
            <GlassFormSection
                title="Assignees"
                description="Assign default users for tasks created from this template (optional)"
            >
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="assignees">Assignees</Label>

                    <SelectUsers
                        onValueChange={(value) => setValue("assignees", value)}
                        defaultValue={
                            defaultData?.assignees?.map((a) => a.id) ?? []
                        }
                    />

                    {errors.assignees && (
                        <p className="text-sm text-red-500">
                            {errors.assignees.message as string}
                        </p>
                    )}
                </div>
            </GlassFormSection>

            {/* Additional Links */}
            <AdditionalLinks />

            {/* Subtasks */}
            <GlassFormSection
                title="Subtasks"
                description="Select existing subtasks to include in this template (optional)"
            >
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="subtaskIds">Subtasks</Label>

                    <TemplateSubtaskSelect
                        onValueChange={(value) => setValue("subtaskIds", value)}
                        defaultValue={
                            defaultData?.subtasks?.map((s) => s.id) ?? []
                        }
                        defaultLabels={
                            defaultData?.subtasks
                                ? new Map(
                                      defaultData.subtasks.map((s) => [
                                          s.id,
                                          `${s.title} (Parent: ${s.parentTaskName})`,
                                      ])
                                  )
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>
        </div>
    );
}
