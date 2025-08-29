import type { Department } from "@gloo-work-portal/api-types";
import { useFormContext } from "react-hook-form";
import {
    GlassFormSection,
    GlassInputField,
    GlassTextareaField,
} from "@/components/ui/glass";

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
                    register={register("name")}
                    error={errors.name?.message as string}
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
                        register={register("baseRatePerHour", {
                            valueAsNumber: true,
                        })}
                        error={errors.baseRatePerHour?.message as string}
                    />

                    <GlassInputField
                        label="Agency Rate per Hour"
                        type="number"
                        placeholder="0.00"
                        prefix="S$"
                        min={0}
                        step="0.01"
                        defaultValue={defaultData?.agencyRatePerHour ?? 0}
                        register={register("agencyRatePerHour", {
                            valueAsNumber: true,
                        })}
                        error={errors.agencyRatePerHour?.message as string}
                    />
                </div>
            </GlassFormSection>

            <GlassFormSection>
                <GlassTextareaField
                    label="Description"
                    placeholder="Add a short description about this department"
                    defaultValue={defaultData?.description ?? ""}
                    register={register("description")}
                    error={errors.description?.message as string}
                />
            </GlassFormSection>
        </div>
    );
}
