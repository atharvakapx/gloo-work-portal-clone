import { IconCategory } from "@tabler/icons-react";
import { useFormContext } from "react-hook-form";
import {
    GlassFormSection,
    GlassInputField,
    GlassTextareaField,
} from "../ui/glass";

export function ServiceCategoryForm() {
    const {
        register,
        formState: { errors },
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection
                title="Basic Information"
                icon={<IconCategory className="size-5" />}
            >
                <div className="flex w-full flex-col gap-6">
                    <GlassInputField
                        name="name"
                        label="Name"
                        required
                        placeholder="Enter service category name"
                        register={register}
                        error={errors.name?.message as string}
                    />

                    <GlassTextareaField
                        name="description"
                        label="Description"
                        placeholder="Enter description"
                        register={register}
                        error={errors.description?.message as string}
                    />
                </div>
            </GlassFormSection>
        </div>
    );
}
