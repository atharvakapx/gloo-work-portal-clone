import type { Project } from "@gloo-work-portal/api-types";
import { PROJECT_STATUS } from "@gloo-work-portal/constants/db";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Controller, useFormContext } from "react-hook-form";
import { SelectClient } from "./select-client";

export function ProjectForm({ defaultData }: { defaultData?: Project }) {
    const {
        register,
        formState: { errors },
        control,
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            {/* title */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                    id="title"
                    {...register("title")}
                    placeholder="Enter project title"
                    defaultValue={defaultData?.title}
                />

                {errors.title && (
                    <p className="text-sm text-red-500">
                        {errors.title.message as string}
                    </p>
                )}
            </div>

            {/* status | client */}
            <div className="grid grid-cols-2 gap-8">
                {/* status */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="status">Status *</Label>
                    <Controller
                        name="status"
                        control={control}
                        render={({ field }) => (
                            <Select
                                onValueChange={field.onChange}
                                value={field.value}
                            >
                                <SelectTrigger id="status" className="w-full">
                                    <SelectValue placeholder="Select a status" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectGroup>
                                        {Object.values(PROJECT_STATUS).map(
                                            (val, idx) => (
                                                <SelectItem
                                                    key={idx}
                                                    value={val}
                                                >
                                                    {Capitalize(val)}
                                                </SelectItem>
                                            )
                                        )}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />

                    {errors.status && (
                        <p className="text-sm text-red-500">
                            {errors.status.message as string}
                        </p>
                    )}
                </div>

                {/* client */}
                <SelectClient defaultData={defaultData} />
            </div>

            {/* start date | end date */}
            <div className="flex w-full gap-8">
                {/* start date */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="startDate">Start Date *</Label>
                    <Controller
                        control={control}
                        name="startDate"
                        render={({ field }) => (
                            <DatePicker
                                selected={
                                    field.value
                                        ? new Date(field.value)
                                        : undefined
                                }
                                onSelect={(date) => {
                                    const iso = date
                                        ? toUTCDateOnlyISOString(date)
                                        : "";
                                    field.onChange(iso);
                                }}
                            />
                        )}
                    />

                    {errors.startDate && (
                        <p className="text-sm text-red-500">
                            {errors.startDate?.message as string}
                        </p>
                    )}
                </div>

                {/* start date */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Controller
                        control={control}
                        name="endDate"
                        render={({ field }) => (
                            <DatePicker
                                selected={
                                    field.value
                                        ? new Date(field.value)
                                        : undefined
                                }
                                onSelect={(date) => {
                                    const iso = date
                                        ? toUTCDateOnlyISOString(date)
                                        : "";
                                    field.onChange(iso);
                                }}
                            />
                        )}
                    />

                    {errors.endDate && (
                        <p className="text-sm text-red-500">
                            {errors.endDate?.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* description */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    {...register("description")}
                    className="max-h-40"
                    placeholder="Add description"
                    defaultValue={defaultData?.description ?? ""}
                />

                {errors.description && (
                    <p className="text-sm text-red-500">
                        {errors.description.message as string}
                    </p>
                )}
            </div>
        </div>
    );
}
