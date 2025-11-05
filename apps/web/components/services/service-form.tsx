import type { Service } from "@gloo-work-portal/api-types";
import { useFormContext } from "react-hook-form";
import {
    GlassFormSection,
    GlassInputField,
    GlassTextareaField,
} from "../ui/glass";
import { SelectCategory } from "./select-category";
import { SelectUser } from "./select-user";

export function ServiceForm({ defaultData }: { defaultData?: Service }) {
    const {
        register,
        formState: { errors },
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            {/* basic information */}
            <GlassFormSection
                title="Basic Information"
                description="Set the basic information for this service"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="Service Name"
                        placeholder="Enter service name"
                        defaultValue={defaultData?.name}
                        register={register}
                        error={errors.name?.message as string}
                        name="name"
                    />

                    <SelectCategory defaultData={defaultData?.category} />

                    <SelectUser defaultData={defaultData?.assignedTo} />
                </div>
            </GlassFormSection>

            {/* hours */}
            <GlassFormSection
                title="Hourly Rates"
                description="Set the billing rates for this department"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="S Hours"
                        type="number"
                        placeholder="0.00"
                        min={0}
                        step="0.5"
                        defaultValue={defaultData?.sHours ?? 0}
                        register={register}
                        error={errors.sHours?.message as string}
                        name="sHours"
                        registerOptions={{
                            valueAsNumber: true,
                        }}
                    />

                    <GlassInputField
                        label="NS Hours"
                        type="number"
                        placeholder="0.00"
                        min={0}
                        step="0.5"
                        defaultValue={defaultData?.nsHours ?? 0}
                        register={register}
                        error={errors.nsHours?.message as string}
                        name="nsHours"
                        registerOptions={{
                            valueAsNumber: true,
                        }}
                    />
                </div>
            </GlassFormSection>

            {/* description */}
            <GlassFormSection>
                <GlassTextareaField
                    label="Description"
                    placeholder="Add a short description about this service"
                    defaultValue={defaultData?.description ?? ""}
                    register={register}
                    error={errors.description?.message as string}
                    name="description"
                />
            </GlassFormSection>
        </div>
    );
}
