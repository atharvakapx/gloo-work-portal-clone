import type { Lead } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Receipt, X } from "lucide-react";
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

export function AdditionalLinks({ defaultData }: { defaultData?: Lead }) {
    const {
        control,
        register,
        formState: { errors },
    } = useFormContext();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "additionalLinks",
    });

    function addItemHandler() {
        append({
            description: "",
            link: "",
        });
    }

    return (
        <GlassFormSection
            title="Additional Links"
            description="Add links related to your submission (e.g., external receipts, references)"
            icon={<Receipt className="size-5" />}
        >
            <div className="space-y-4">
                {fields.map((item, index) => (
                    <GlassCard
                        key={item.id}
                        variant="subtle"
                        className="hover:border-border/50 p-6 transition-all duration-200"
                    >
                        <div className="flex gap-4">
                            {/* Description */}
                            <div className="w-full">
                                <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                    Description
                                </Label>
                                <Input
                                    {...register(
                                        `additionalLinks.${index}.description`
                                    )}
                                    placeholder="Describe the link"
                                    className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                />
                                {getItemError(
                                    errors.additionalLinks as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "description"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.additionalLinks as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "description"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Link */}
                            <div className="w-full">
                                <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                    URL
                                </Label>
                                <Input
                                    {...register(
                                        `additionalLinks.${index}.link`
                                    )}
                                    placeholder="https://example.com"
                                    className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                />
                                {getItemError(
                                    errors.additionalLinks as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "link"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.additionalLinks as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "link"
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

            {errors.additionalLinks && (
                <p className="px-2 text-sm text-red-500">
                    {errors.additionalLinks?.message as string}
                </p>
            )}

            <div className="border-border/30 mt-6 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                    onClick={addItemHandler}
                >
                    + Add Link
                </Button>
            </div>
        </GlassFormSection>
    );
}
