"use client";

import { GlassCard, GlassFormSection } from "@/components/ui/glass";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Pencil, X } from "lucide-react";
import {
    useFieldArray,
    useFormContext,
    type FieldError,
} from "react-hook-form";

export function AddNotes() {
    const {
        control,
        register,
        formState: { errors },
    } = useFormContext();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "notes",
    });

    return (
        <GlassFormSection
            title="Additional Notes"
            description="Add any extra information here"
            icon={<Pencil className="size-5" />}
        >
            <div className="space-y-4">
                {fields.map((field, index) => {
                    const noteError = (
                        errors?.notes as FieldError[] | undefined
                    )?.[index];

                    return (
                        <GlassCard
                            key={field.id}
                            variant="subtle"
                            className="hover:border-border/50 p-6 transition-all duration-200"
                        >
                            <div className="flex w-full items-start gap-4">
                                <div className="flex-1">
                                    <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                        Note {index + 1}
                                    </Label>

                                    <Input
                                        {...register(`notes.${index}`)}
                                        placeholder="Enter your note here..."
                                        className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                    />

                                    {noteError && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {noteError.message}
                                        </p>
                                    )}
                                </div>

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
                    );
                })}
            </div>

            <div className="border-border/30 mt-6 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                    onClick={() => append("")}
                >
                    + Add Note
                </Button>
            </div>
        </GlassFormSection>
    );
}
