import type { Project } from "@gloo-work-portal/api-types";
import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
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
import { SelectUser } from "./select-user";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

export function ProjectAccessForm({ defaultData }: { defaultData: Project }) {
    const {
        control,
        formState: { errors },
        watch,
        register,
    } = useFormContext();

    const { fields, append, update, remove } = useFieldArray({
        control,
        name: "items",
    });

    const items = watch("items");

    function addItemHandler() {
        append({
            userId: "",
            accessType: "",
            access: true,
            bHours: 0,
            nbHours: 0,
        });
    }

    function softRemove(index: number) {
        const current = items[index];
        if (!current.userId) {
            remove(index);
        } else {
            update(index, { ...current, access: false });
        }
    }

    // Only show items that are currently granted (access=true)
    const visibleFields = fields.filter(
        (_, idx) => items?.[idx]?.access !== false
    );

    const currentUserIds =
        items
            ?.filter(
                (item: { access?: boolean; userId?: string }) =>
                    item.access !== false && item.userId
            )
            .map((item: { userId?: string }) => item.userId) ?? [];

    return (
        <div className="flex flex-col gap-6">
            {/* Display user name */}
            <div className="flex flex-col gap-1">
                <Label>Project</Label>
                <span className="font-medium">{defaultData.title}</span>
            </div>

            {/* Access Items */}
            <div className="flex flex-col gap-8">
                {visibleFields.map((item) => {
                    const realIndex = fields.findIndex((f) => f.id === item.id);

                    return (
                        <div
                            key={item.id}
                            className="grid w-full grid-cols-11 gap-4"
                        >
                            {/* User Select */}
                            <div className="col-span-4 flex flex-col gap-2">
                                <Label htmlFor="userId">Select User</Label>

                                <SelectUser
                                    index={realIndex}
                                    defaultUser={
                                        defaultData?.team?.[realIndex]?.user
                                    }
                                    excludeUserIds={currentUserIds}
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "userId"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "userId"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* access Select */}
                            <div className="col-span-2 flex flex-col gap-2">
                                <Label>Access</Label>

                                <Controller
                                    control={control}
                                    name={`items.${realIndex}.accessType`}
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <SelectTrigger className="w-full cursor-pointer">
                                                <SelectValue placeholder="Select access type" />
                                            </SelectTrigger>

                                            <SelectContent className="max-h-40 w-full overflow-y-auto">
                                                {Object.entries(
                                                    PROJECT_ACCESS_TYPES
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
                                    "accessType"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "accessType"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Billable Hours */}
                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`bHours-${realIndex}`}>
                                    Billable Hours (B)
                                </Label>
                                <Input
                                    id={`bHours-${realIndex}`}
                                    {...register(`items.${realIndex}.bHours`, {
                                        valueAsNumber: true,
                                    })}
                                    type="number"
                                    placeholder="e.g. 2"
                                    min={0}
                                    step="0.25"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "bHours"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "bHours"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Non-Billable Hours */}
                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`nbHours-${realIndex}`}>
                                    Non-Billable Hours (NB)
                                </Label>
                                <Input
                                    id={`nbHours-${realIndex}`}
                                    {...register(`items.${realIndex}.nbHours`, {
                                        valueAsNumber: true,
                                    })}
                                    type="number"
                                    placeholder="e.g. 1.5"
                                    min={0}
                                    step="0.25"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "nbHours"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "nbHours"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Remove Button */}
                            <div className="col-span-1 flex items-start justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => softRemove(realIndex)}
                                    className="mt-5"
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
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
                    + Add Member
                </Button>
            </div>
        </div>
    );
}
