import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { User, X } from "lucide-react";
import {
    useFieldArray,
    useFormContext,
    type FieldErrors,
} from "react-hook-form";
import { GlassCard, GlassFormSection } from "../ui/glass";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

export function BasicInformation() {
    const {
        control,
        register,
        formState: { errors },
        watch,
    } = useFormContext();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "contacts",
    });

    function addItemHandler() {
        append({
            name: "",
            email: "",
        });
    }

    return (
        <GlassFormSection
            title="Basic Information"
            description="Essential client contact details"
            icon={<User className="size-5" />}
        >
            <div className="space-y-4">
                {fields.map((item, index) => (
                    <GlassCard
                        key={item.id}
                        variant="subtle"
                        className="hover:border-border/50 p-6 transition-all duration-200"
                    >
                        <div className="flex gap-4">
                            {/* Name */}
                            <div className="w-full">
                                <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                    Name
                                </Label>

                                <Input
                                    {...register(`contacts.${index}.name`)}
                                    placeholder="Enter contact name"
                                    className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                />

                                {getItemError(
                                    errors.contacts as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "name"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.contacts as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "name"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* email */}
                            <div className="w-full">
                                <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                    Email
                                </Label>

                                <div className="flex items-center gap-2">
                                    <Input
                                        {...register(`contacts.${index}.email`)}
                                        placeholder="Enter email address"
                                        type="email"
                                        className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                    />
                                </div>

                                {getItemError(
                                    errors.contacts as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "email"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.contacts as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "email"
                                        )}
                                    </p>
                                )}
                            </div>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => remove(index)}
                                className="mt-7 transition-colors hover:bg-red-500/10 hover:text-red-500"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </GlassCard>
                ))}
            </div>

            {errors.contacts && (
                <p className="px-2 text-sm text-red-500">
                    {errors.contacts?.message as string}
                </p>
            )}

            <div className="border-border/30 mt-6 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                    onClick={addItemHandler}
                >
                    + Add Contact
                </Button>
            </div>
        </GlassFormSection>
    );
}

{
    // <GlassFormSection
    //     title="Basic Information"
    //     description="Essential client contact details"
    //     icon={<User className="size-5" />}
    // >
    //     <div className="grid grid-cols-2 gap-6">
    //         <GlassInputField
    //             name="name"
    //             label="Name"
    //             required
    //             placeholder="Enter client name"
    //             defaultValue={defaultData?.name}
    //             register={register}
    //             error={errors.name?.message as string}
    //         />
    //         <GlassInputField
    //             name="email"
    //             label="Email"
    //             type="email"
    //             placeholder="Enter email address"
    //             defaultValue={defaultData?.email ?? ""}
    //             register={register}
    //             error={errors.email?.message as string}
    //         />
    //     </div>
    // </GlassFormSection>;
}
