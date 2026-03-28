import type { Project } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Label } from "@gloo-work-portal/ui/components/label";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Clock } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { AdditionalLinks } from "../leads/additional-links";
import {
    GlassCard,
    GlassDateField,
    GlassFormSection,
    GlassTextareaField,
} from "../ui/glass";
import { FileUploader } from "../upload/file-uploader";
import { SelectResponser } from "./select-responser";

export function SubmissionForm({ project }: { project: Project }) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection
                title="Response Deadline"
                description="When do you need to respond to this submission?"
                icon={<Clock className="size-5" />}
            >
                {/* select responser | responseDeadline */}
                <div className="grid grid-cols-2 gap-8">
                    {/* responser */}
                    <SelectResponser team={project.team ?? []} />

                    {/* response deadline */}
                    <GlassDateField
                        name="responseDeadline"
                        label="Response Deadline"
                        required
                        control={control}
                        error={errors.responseDeadline?.message as string}
                        disablePastDates
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("responseDeadline", iso);
                        }}
                    />
                </div>
            </GlassFormSection>

            <GlassFormSection>
                <GlassTextareaField
                    label="Description"
                    placeholder="Add description"
                    register={register}
                    error={errors.description?.message as string}
                    name="description"
                />
            </GlassFormSection>

            {/* attachment */}

            <GlassCard className="hover:border-border/50 p-6 transition-all duration-200">
                <div className="flex flex-col gap-3">
                    <Label className="text-card-foreground font-semibold">
                        Attachment
                    </Label>
                    <div className="bg-card/20 border-border/30 rounded-lg border p-4">
                        <Controller
                            control={control}
                            name={"fileId"}
                            render={({ field }) => {
                                return (
                                    <FileUploader
                                        type={
                                            UPLOAD_TYPES.PROJECT_SUBMISSION_FILE
                                        }
                                        maxSizeInMB={20}
                                        onUploaded={(id) => field.onChange(id)}
                                    />
                                );
                            }}
                        />
                    </div>

                    {errors.fileId && (
                        <p className="text-sm text-red-500">
                            {errors.fileId.message as string}
                        </p>
                    )}
                </div>
            </GlassCard>

            {/* additional links */}
            <AdditionalLinks />
        </div>
    );
}
