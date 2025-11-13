import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Switch } from "@gloo-work-portal/ui/components/switch";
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

export function ClientContacts() {
    const {
        control,
        register,
        formState: { errors },
        watch,
        setValue,
    } = useFormContext();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "clientContacts",
    });

    function addItemHandler() {
        append({
            name: "",
            email: "",
            isPrimary: false,
        });
    }

    // Watch all contacts
    const clientContacts = watch("clientContacts") || [];

    function handlePrimaryChange(index: number) {
        // Turn off all others and enable only the selected one
        clientContacts.forEach((_: unknown, i: number) => {
            setValue(`clientContacts.${i}.isPrimary`, i === index);
        });
    }

    return (
        <GlassFormSection
            title="Contacts Information"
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
                                    {...register(
                                        `clientContacts.${index}.name`
                                    )}
                                    placeholder="Enter contact name"
                                    className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                />

                                {getItemError(
                                    errors.clientContacts as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "name"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.clientContacts as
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
                                        {...register(
                                            `clientContacts.${index}.email`
                                        )}
                                        placeholder="Enter email address"
                                        type="email"
                                        className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                    />
                                </div>

                                {getItemError(
                                    errors.clientContacts as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "email"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.clientContacts as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "email"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* is primary */}
                            <div>
                                <Label
                                    htmlFor={`clientContacts.${index}.isPrimary`}
                                    className="text-card-foreground mb-2 block text-sm font-semibold"
                                >
                                    Primary
                                </Label>

                                <Switch
                                    checked={!!clientContacts[index]?.isPrimary}
                                    onCheckedChange={() =>
                                        handlePrimaryChange(index)
                                    }
                                    id={`clientContacts.${index}.isPrimary`}
                                />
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

            {errors.clientContacts && (
                <p className="px-2 text-sm text-red-500">
                    {errors.clientContacts?.message as string}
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
