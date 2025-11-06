import type { Service } from "@gloo-work-portal/api-types";
import { useFormContext } from "react-hook-form";
import {
    GlassFormSection,
    GlassInputField,
    GlassTextareaField,
} from "../ui/glass";
import { AssignedUsersSection } from "./assigned-users-section";
import { SelectCategory } from "./select-category";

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
                </div>
            </GlassFormSection>

            {/* assigned users */}
            <AssignedUsersSection />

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
