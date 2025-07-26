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

    const { fields, append, update } = useFieldArray({
        control,
        name: "items",
    });

    const items = watch("items");

    function addItemHandler() {
        append({ app: "", role: "", access: true });
    }

    function softRemove(index: number) {
        const current = items[index];
        update(index, { ...current, access: false });
    }

    // Only show items that are currently granted (access=true)
    const visibleFields = fields.filter(
        (_, idx) => items?.[idx]?.access !== false
    );

    return (
        <div className="flex flex-col gap-6">
            {/* Display user name */}
            <div className="flex flex-col gap-1">
                <Label>User</Label>
                <span className="font-medium">
                    {defaultData?.name || "Unknown User"}
                </span>
            </div>

            {/* App Access Items */}
            <div className="flex flex-col gap-8">
                {visibleFields.map((item, index) => {
                    const realIndex = fields.findIndex((f) => f.id === item.id);

                    return (
                        <div
                            key={item.id}
                            className="flex w-full items-end justify-between gap-8"
                        >
                            {/* App Select */}
                            <div className="flex w-2/3 flex-col gap-2">
                                <Label>App</Label>
                                <Controller
                                    control={control}
                                    name={`items.${realIndex}.app`}
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Select app" />
                                            </SelectTrigger>

                                            <SelectContent className="max-h-40 w-full overflow-y-auto">
                                                {Object.entries(APPS).map(
                                                    ([label, value]) => (
                                                        <SelectItem
                                                            key={value}
                                                            value={value}
                                                        >
                                                            {Capitalize(label)}
                                                        </SelectItem>
                                                    )
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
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
                            <div className="flex w-1/3 flex-col gap-2">
                                <Label>Access</Label>

                                <Controller
                                    control={control}
                                    name={`items.${realIndex}.role`}
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <SelectTrigger className="w-full cursor-pointer">
                                                <SelectValue placeholder="Select role" />
                                            </SelectTrigger>

                                            <SelectContent className="max-h-40 w-full overflow-y-auto">
                                                {Object.entries(
                                                    APP_ACCESS_TYPES
                                                ).map(([label, value]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {Capitalize(label)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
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
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>
                    );
                })}

                {errors.items && typeof errors.items?.message === "string" && (
                    <p className="text-sm text-red-500">
                        {errors.items.message}
                    </p>
                )}

                <Button
                    type="button"
                    variant="outline"
                    onClick={addItemHandler}
                    className="w-fit"
                >
                    + Add App Access
                </Button>
            </div>
        </div>
    );
}
