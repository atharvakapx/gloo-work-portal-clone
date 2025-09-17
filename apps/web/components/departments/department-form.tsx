import {
    GlassFormSection,
    GlassInputField,
    GlassTextareaField,
} from "@/components/ui/glass";
import type { Department } from "@gloo-work-portal/api-types";
import { useFormContext } from "react-hook-form";

export function DepartmentForm({ defaultData }: { defaultData?: Department }) {
    const {
        register,
        formState: { errors },
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection>
                <GlassInputField
                    label="Department Name"
                    required
                    placeholder="Enter department name"
                    defaultValue={defaultData?.name}
                    register={register}
                    error={errors.name?.message as string}
                    name="name"
                />
            </GlassFormSection>

            <GlassFormSection
                title="Hourly Rates"
                description="Set the billing rates for this department"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="Base Rate per Hour"
                        type="number"
                        placeholder="0.00"
                        prefix="S$"
                        min={0}
                        step="0.01"
                        defaultValue={defaultData?.baseRatePerHour ?? 0}
                        register={register}
                        error={errors.baseRatePerHour?.message as string}
                        name="baseRatePerHour"
                        registerOptions={{
                            valueAsNumber: true,
                        }}
                    />

                    <GlassInputField
                        label="Agency Rate per Hour"
                        type="number"
                        placeholder="0.00"
                        prefix="S$"
                        min={0}
                        step="0.01"
                        defaultValue={defaultData?.agencyRatePerHour ?? 0}
                        register={register}
                        error={errors.agencyRatePerHour?.message as string}
                        name="agencyRatePerHour"
                        registerOptions={{
                            valueAsNumber: true,
                        }}
                    />
                </div>
            </GlassFormSection>

            <GlassFormSection>
                <GlassTextareaField
                    label="Description"
                    placeholder="Add a short description about this department"
                    defaultValue={defaultData?.description ?? ""}
                    register={register}
                    error={errors.description?.message as string}
                    name="description"
                />
            </GlassFormSection>
        </div>
    );
}
