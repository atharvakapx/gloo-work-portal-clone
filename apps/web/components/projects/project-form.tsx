import {
    GlassDateField,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
    GlassTextareaField,
} from "@/components/ui/glass";
import type { Project } from "@gloo-work-portal/api-types";
import { PROJECT_STATUS } from "@gloo-work-portal/constants/db";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Calendar, DollarSign, FileText, Settings } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { SelectClient } from "../shared/select-client";

export function ProjectForm({ defaultData }: { defaultData?: Project }) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection
                title="Project Title"
                icon={<FileText className="size-5" />}
            >
                <GlassInputField
                    name="title"
                    label="Project Title"
                    required
                    placeholder="Enter project title"
                    defaultValue={defaultData?.title}
                    register={register}
                    error={errors.title?.message as string}
                />
            </GlassFormSection>

            <GlassFormSection
                title="Project Details"
                description="Set the status and assign a client"
                icon={<Settings className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassSelectField
                        name="status"
                        label="Status"
                        required
                        placeholder="Select a status"
                        control={control}
                        error={errors.status?.message as string}
                        options={Object.values(PROJECT_STATUS).map(
                            (status) => ({
                                value: status,
                                label: Capitalize(status),
                            })
                        )}
                    />

                    <SelectClient defaultData={defaultData?.client} />
                </div>
            </GlassFormSection>

            <GlassFormSection
                title="Project Revenue"
                description="Enter the customer/project revenue amount"
                icon={<DollarSign className="size-5" />}
            >
                <GlassInputField
                    name="revenue"
                    label="Revenue (S$)"
                    placeholder="Enter project revenue"
                    type="number"
                    step="0.01"
                    min={0}
                    prefix="S$"
                    defaultValue={
                        defaultData?.revenue
                            ? Number(defaultData.revenue)
                            : undefined
                    }
                    register={register}
                    registerOptions={{
                        valueAsNumber: true,
                    }}
                    error={errors.revenue?.message as string}
                />
            </GlassFormSection>

            <GlassFormSection
                title="Project Timeline"
                description="Set the project duration"
                icon={<Calendar className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassDateField
                        name="startDate"
                        label="Start Date"
                        required
                        control={control}
                        error={errors.startDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("startDate", iso);
                        }}
                        defaultValue={
                            defaultData?.startDate
                                ? new Date(defaultData.startDate)
                                : undefined
                        }
                    />

                    <GlassDateField
                        name="endDate"
                        label="End Date"
                        control={control}
                        error={errors.endDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("endDate", iso);
                        }}
                        defaultValue={
                            defaultData?.endDate
                                ? new Date(defaultData.endDate)
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>

            <GlassFormSection title="Description">
                <GlassTextareaField
                    name="description"
                    label="Description"
                    placeholder="Add a detailed description of the project"
                    className="max-h-40"
                    defaultValue={defaultData?.description ?? ""}
                    register={register}
                    error={errors.description?.message as string}
                />
            </GlassFormSection>
        </div>
    );
}
