import type { TimeEntry } from "@gloo-work-portal/api-types";
import {
    PROJECT_TYPE,
    TIME_ENTRY_CATEGORIES,
} from "@gloo-work-portal/constants/db";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { SelectLead } from "./select-lead";
import { SelectProject } from "./select-project";

export function SelectCategory({ defaultData }: { defaultData?: TimeEntry }) {
    const {
        formState: { errors },
        control,
    } = useFormContext();

    const category = useWatch({ control, name: "category" });

    return (
        <>
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="category">Category *</Label>
                <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger id="category" className="w-full">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(TIME_ENTRY_CATEGORIES).map(
                                        (val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        )
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )}
                />

                {errors.category && (
                    <p className="text-sm text-red-500">
                        {errors.category.message as string}
                    </p>
                )}
            </div>

            {category === TIME_ENTRY_CATEGORIES.PROJECTS && (
                <SelectProject
                    defaultData={defaultData?.project ?? undefined}
                    projectType={PROJECT_TYPE.PROJECT}
                    label="Project"
                />
            )}

            {category === TIME_ENTRY_CATEGORIES.RETAINERS && (
                <SelectProject
                    defaultData={defaultData?.project ?? undefined}
                    projectType={PROJECT_TYPE.RETAINER}
                    label="Retainer"
                />
            )}

            {category === TIME_ENTRY_CATEGORIES.PITCH && (
                <SelectLead defaultData={defaultData?.lead ?? undefined} />
            )}
        </>
    );
}
