import { Button } from "@gloo-work-portal/ui/components/button";
import { X } from "lucide-react";
import {
    useFieldArray,
    useFormContext,
    type FieldErrors,
} from "react-hook-form";
import { GlassCard, GlassFormSection, GlassInputField } from "../ui/glass";
import { SelectUser } from "./select-user";

// Helper to get field-level errors
const getItemError = (
    arrErrors: FieldErrors | undefined,
    index: number,
    field: string
) => arrErrors?.[index]?.[field]?.message;

export function AssignedUsersSection() {
    const {
        control,
        register,
        formState: { errors },
    } = useFormContext();

    // Use useFieldArray for dynamic assignedUsers
    const { fields, append, remove } = useFieldArray({
        control,
        name: "assignedUsers",
    });

    return (
        <GlassFormSection
            title="Assigned Users & Hours"
            description="Assign users to this service and set their hours"
        >
            <div className="space-y-4">
                {fields.map((item, index) => (
                    <GlassCard
                        key={item.id}
                        variant="subtle"
                        className="hover:border-border/50 p-6 transition-all duration-200"
                    >
                        <div className="flex items-start justify-between gap-4">
                            {/* User Selection */}
                            <SelectUser
                                index={index}
                                // defaultData={
                                //     item.userId
                                //         ? { id: item.userId, name: "" }
                                //         : undefined
                                // }
                            />

                            {/* S Hours */}
                            <GlassInputField
                                label="S Hours"
                                className="w-full"
                                type="number"
                                placeholder="0.00"
                                min={0}
                                step="0.5"
                                register={register}
                                name={`assignedUsers.${index}.sHours`}
                                registerOptions={{ valueAsNumber: true }}
                                error={getItemError(
                                    errors.assignedUsers as
                                        | FieldErrors
                                        | undefined,
                                    index,
                                    "sHours"
                                )}
                            />

                            {/* NS Hours */}
                            <GlassInputField
                                label="NS Hours"
                                type="number"
                                placeholder="0.00"
                                className="w-full"
                                min={0}
                                step="0.5"
                                register={register}
                                name={`assignedUsers.${index}.nsHours`}
                                registerOptions={{ valueAsNumber: true }}
                                error={getItemError(
                                    errors.assignedUsers as
                                        | FieldErrors
                                        | undefined,
                                    index,
                                    "nsHours"
                                )}
                            />

                            {/* Remove Button */}
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => remove(index)}
                                className="mt-6 transition-colors hover:bg-red-500/10 hover:text-red-500"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </GlassCard>
                ))}
            </div>

            {/* Parent-level array errors */}
            {errors.assignedUsers?.message && (
                <p className="mt-2 px-2 text-sm text-red-500">
                    {errors.assignedUsers?.message as string}
                </p>
            )}

            {/* Add User Button */}
            <div className="border-border/30 mt-6 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                    onClick={() =>
                        append({ userId: "", sHours: 0, nsHours: 0 })
                    }
                >
                    + Add User
                </Button>
            </div>
        </GlassFormSection>
    );
}
