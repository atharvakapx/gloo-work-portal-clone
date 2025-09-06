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

    const { fields, append, update } = useFieldArray({
        control,
        name: "items",
    });

    const items = watch("items");

    function addItemHandler() {
        append({ userId: "", accessType: "", access: true, noOfHours: 0 });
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
                <Label>Project</Label>
                <span className="font-medium">{defaultData.title}</span>
            </div>

            {/* Access Items */}
            <div className="flex flex-col gap-8">
                {visibleFields.map((item, index) => {
                    const realIndex = fields.findIndex((f) => f.id === item.id);

                    return (
                        <div
                            key={item.id}
                            className="flex w-full items-start justify-between gap-8"
                        >
                            {/* User Select */}
                            <div className="flex w-1/3 flex-col gap-2">
                                <Label htmlFor="userId">Select User</Label>

                                <SelectUser
                                    index={realIndex}
                                    defaultUser={
                                        defaultData?.team?.[realIndex]?.user
                                    }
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
                                            index,
                                            "userId"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* access Select */}
                            <div className="flex w-1/3 flex-col gap-2">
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
                                            index,
                                            "accessType"
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* no of hours */}
                            <div className="flex w-1/3 flex-col gap-2">
                                <Label htmlFor="noOfHours">No. of hours</Label>
                                <Input
                                    id="noOfHours"
                                    {...register(
                                        `items.${realIndex}.noOfHours`,
                                        {
                                            valueAsNumber: true,
                                        }
                                    )}
                                    type="number"
                                    placeholder="eg: 2 hours"
                                    min={0}
                                    step="0.05"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "noOfHours"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "noOfHours"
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
                                className="mt-5"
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
                    + Add Member
                </Button>
            </div>
        </div>
    );
}
