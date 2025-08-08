import type { Project } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Controller, useFormContext } from "react-hook-form";
import { FileUploader } from "../upload/file-uploader";
import { SelectResponser } from "./select-responser";

export function SubmissionForm({ project }: { project: Project }) {
    const {
        register,
        formState: { errors },
        control,
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            {/* select responser | responseDeadline */}
            <div className="grid grid-cols-2 gap-8">
                {/* responser */}
                <SelectResponser team={project.team ?? []} />

                {/* response deadline */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="responseDeadline">
                        Response Deadline *
                    </Label>
                    <Controller
                        control={control}
                        name="responseDeadline"
                        render={({ field }) => (
                            <DatePicker
                                selected={
                                    field.value
                                        ? new Date(field.value)
                                        : undefined
                                }
                                onSelect={(date) => {
                                    const iso = date
                                        ? toUTCDateOnlyISOString(date)
                                        : "";
                                    field.onChange(iso);
                                }}
                            />
                        )}
                    />

                    {errors.responseDeadline && (
                        <p className="text-sm text-red-500">
                            {errors.responseDeadline?.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* description */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                    id="description"
                    {...register("description")}
                    className="max-h-40"
                    placeholder="Add description"
                />

                {errors.description && (
                    <p className="text-sm text-red-500">
                        {errors.description.message as string}
                    </p>
                )}
            </div>

            {/* attachment */}
            <div className="flex flex-col gap-2">
                <Label>Attachment</Label>
                <Controller
                    control={control}
                    name={"fileId"}
                    render={({ field }) => {
                        return (
                            <FileUploader
                                type={UPLOAD_TYPES.PROJECT_SUBMISSION_FILE}
                                maxSizeInMB={2100}
                                onUploaded={(id) => field.onChange(id)}
                            />
                        );
                    }}
                />

                {errors.fileId && (
                    <p className="text-sm text-red-500">
                        {errors.fileId.message as string}
                    </p>
                )}
            </div>
        </div>
    );
}
