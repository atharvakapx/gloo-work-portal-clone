import {
    GlassDateField,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
    GlassTextareaField,
} from "@/components/ui/glass";
import type { Project } from "@gloo-work-portal/api-types";
import { PROJECT_STATUS, PROJECT_TYPE } from "@gloo-work-portal/constants/db";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Calendar, FileText, Settings } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { AdditionalLinks } from "../leads/additional-links";
import { SelectClient } from "../shared/select-client";
import { ProjectInvoices } from "./project-invoices";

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
                description="Set the status, type, and assign a client"
                icon={<Settings className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassSelectField
                        name="type"
                        label="Type"
                        required
                        placeholder="Select a type"
                        control={control}
                        error={errors.type?.message as string}
                        options={Object.values(PROJECT_TYPE).map((type) => ({
                            value: type,
                            label: Capitalize(type),
                        }))}
                    />

                    <SelectClient defaultData={defaultData?.client} />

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
                </div>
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
                        disablePastDates={!defaultData}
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
                        disablePastDates={!defaultData}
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

            <AdditionalLinks />

            <ProjectInvoices defaultData={defaultData?.invoices} />
        </div>
    );
}
