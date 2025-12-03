import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Link2, X } from "lucide-react";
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

export function AdditionalLinks() {
    const {
        control,
        register,
        formState: { errors },
        watch,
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
            description="Attach any additional URLs"
            icon={<Link2 className="size-5" />}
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
                                    placeholder="What is this link?"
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

                                <div className="flex items-center gap-2">
                                    <Input
                                        {...register(
                                            `additionalLinks.${index}.link`
                                        )}
                                        placeholder="https://example.com"
                                        className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                    />

                                    {/* If link is valid, show clickable icon */}
                                    {watch(`additionalLinks.${index}.link`) && (
                                        <a
                                            href={
                                                watch(
                                                    `additionalLinks.${index}.link`
                                                ).startsWith("http")
                                                    ? watch(
                                                          `additionalLinks.${index}.link`
                                                      )
                                                    : `https://${watch(`additionalLinks.${index}.link`)}`
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:text-primary/80 transition-colors"
                                            title="Open link"
                                        >
                                            <Link2 className="h-5 w-5" />
                                        </a>
                                    )}
                                </div>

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
