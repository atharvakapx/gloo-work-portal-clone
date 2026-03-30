import type { User } from "@gloo-work-portal/api-types";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { X } from "lucide-react";
import {
    Controller,
    useFieldArray,
    useFormContext,
    type FieldErrors,
} from "react-hook-form";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

export function AccessForm({ defaultData }: { defaultData?: User }) {
    const {
        control,
        formState: { errors },
        watch,
    } = useFormContext();

    const { fields, append, update, remove } = useFieldArray({
        control,
        name: "items",
    });

    const items = watch("items");

    function addItemHandler() {
        append({ app: "", role: "", access: true });
    }

    function softRemove(index: number) {
        const current = items[index];
        if (!current.app) {
            remove(index);
        } else {
            update(index, { ...current, access: false });
        }
    }

    // Only show items that are currently granted (access=true)
    const visibleFields = fields.filter(
        (_, idx) => items?.[idx]?.access !== false
    );

    return (
        <div className="flex flex-col gap-6">
            {/* Display user name */}
            <div className="bg-card/50 border-border/50 rounded-2xl border p-6 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                        <span className="text-lg font-bold">
                            {defaultData?.name?.charAt(0)?.toUpperCase() || "U"}
                        </span>
                    </div>
                    <div>
                        <Label className="text-muted-foreground text-sm font-medium">
                            User
                        </Label>
                        <div className="text-card-foreground text-lg font-bold">
                            {defaultData?.name || "Unknown User"}
                        </div>
                    </div>
                </div>
            </div>

            {/* App Access Items */}
            <div className="flex flex-col gap-4">
                {visibleFields.map((item, index) => {
                    const realIndex = fields.findIndex((f) => f.id === item.id);

                    return (
                        <div
                            key={item.id}
                            className="bg-card/50 border-border/50 hover:border-border/70 rounded-2xl border p-6 backdrop-blur-sm transition-all duration-200"
                        >
                            <div className="flex w-full items-end justify-between gap-6">
                                {/* App Select */}
                                <div className="flex w-2/3 flex-col gap-3">
                                    <Label className="text-card-foreground font-semibold">
                                        App
                                    </Label>
                                    <Controller
                                        control={control}
                                        name={`items.${realIndex}.app`}
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger className="bg-card/30 border-border/40 hover:bg-card/50 transition-colors">
                                                    <SelectValue placeholder="Select app" />
                                                </SelectTrigger>

                                                <SelectContent className="bg-card/90 border-border/50 backdrop-blur-lg">
                                                    {Object.entries(APPS)
                                                        .filter(
                                                            // eslint-disable-next-line @typescript-eslint/no-unused-vars
                                                            ([_, value]) => {
                                                                // Filter out apps that are already selected in other items
                                                                const selectedApps =
                                                                    items
                                                                        .map(
                                                                            (
                                                                                item: {
                                                                                    app: string;
                                                                                    access: boolean;
                                                                                },
                                                                                idx: number
                                                                            ) =>
                                                                                idx !==
                                                                                    realIndex &&
                                                                                item.access !==
                                                                                    false
                                                                                    ? item.app
                                                                                    : null
                                                                        )
                                                                        .filter(
                                                                            Boolean
                                                                        );
                                                                return !selectedApps.includes(
                                                                    value
                                                                );
                                                            }
                                                        )
                                                        .map(
                                                            ([
                                                                label,
                                                                value,
                                                            ]) => (
                                                                <SelectItem
                                                                    key={value}
                                                                    value={
                                                                        value
                                                                    }
                                                                    className="hover:bg-primary/10"
                                                                >
                                                                    {Capitalize(
                                                                        label
                                                                    )}
                                                                </SelectItem>
                                                            )
                                                        )}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                    {getItemError(
                                        errors.items as
                                            | FieldErrors[]
                                            | undefined,
                                        realIndex,
                                        "app"
                                    ) && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {getItemError(
                                                errors.items as
                                                    | FieldErrors[]
                                                    | undefined,
                                                index,
                                                "app"
                                            )}
                                        </p>
                                    )}
                                </div>

                                {/* Role Select */}
                                <div className="flex w-1/3 flex-col gap-3">
                                    <Label className="text-card-foreground font-semibold">
                                        Access Type
                                    </Label>

                                    <Controller
                                        control={control}
                                        name={`items.${realIndex}.role`}
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger className="bg-card/30 border-border/40 hover:bg-card/50 transition-colors">
                                                    <SelectValue placeholder="Select access" />
                                                </SelectTrigger>

                                                <SelectContent className="bg-card/90 border-border/50 backdrop-blur-lg">
                                                    {Object.entries(
                                                        APP_ACCESS_TYPES
                                                    ).map(([label, value]) => (
                                                        <SelectItem
                                                            key={value}
                                                            value={value}
                                                            className="hover:bg-primary/10"
                                                        >
                                                            {Capitalize(label)}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />

                                    {getItemError(
                                        errors.items as
                                            | FieldErrors[]
                                            | undefined,
                                        realIndex,
                                        "role"
                                    ) && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {getItemError(
                                                errors.items as
                                                    | FieldErrors[]
                                                    | undefined,
                                                index,
                                                "role"
                                            )}
                                        </p>
                                    )}
                                </div>

                                {/* Remove Button */}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => softRemove(realIndex)}
                                    className="mt-6 transition-colors hover:bg-red-500/10 hover:text-red-500"
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </div>
                    );
                })}

                {errors.items && typeof errors.items?.message === "string" && (
                    <p className="px-2 text-sm text-red-500">
                        {errors.items.message}
                    </p>
                )}

                <Button
                    type="button"
                    variant="outline"
                    onClick={addItemHandler}
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                >
                    + Add App Access
                </Button>
            </div>
        </div>
    );
}
