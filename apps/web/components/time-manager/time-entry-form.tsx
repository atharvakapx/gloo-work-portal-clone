"use client";

import type { TimeEntry } from "@gloo-work-portal/api-types";
import {
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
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
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Pencil } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";
import { AdditionalLinks } from "./additional-links";
import { AddNotes } from "./add-notes";
import { SelectCategory } from "./select-category";
import { SelectTask } from "./select-task";
import { TaskStatusSync } from "./task-status-sync";
import { TimeDetails } from "./time-details";

export function TimeEntryForm({ defaultData }: { defaultData?: TimeEntry }) {
    const {
        register,
        formState: { errors },
        control,
        watch,
    } = useFormContext();

    const formTaskId = watch("taskId") as string | undefined | null;
    const taskId = formTaskId || defaultData?.task?.id;

    return (
        <div className="flex w-full flex-col gap-6">
            <TimeDetails />

            <GlassFormSection
                title="Information"
                description="Add any extra information here"
                icon={<Pencil className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                    {/* name */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="name">Title *</Label>
                        <Input
                            id="title"
                            {...register("title")}
                            placeholder="Enter title"
                            defaultValue={defaultData?.title}
                        />

                        {errors.title && (
                            <p className="text-sm text-red-500">
                                {errors.title.message as string}
                            </p>
                        )}
                    </div>

                    {/* category | select project | select client */}
                    <SelectCategory defaultData={defaultData} />

                    {/* type */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="type">Type *</Label>
                        <Controller
                            name="type"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    onValueChange={field.onChange}
                                    value={field.value}
                                >
                                    <SelectTrigger id="type" className="w-full">
                                        <SelectValue placeholder="Select a type" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.values(
                                                TIME_ENTRY_TYPES
                                            ).map((val, idx) => (
                                                <SelectItem
                                                    key={idx}
                                                    value={val}
                                                >
                                                    {Capitalize(val)}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            )}
                        />

                        {errors.type && (
                            <p className="text-sm text-red-500">
                                {errors.type.message as string}
                            </p>
                        )}
                    </div>

                    {/* task */}
                    <SelectTask defaultData={defaultData?.task ?? undefined} />

                    {/* status */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="type">Status *</Label>
                        <Controller
                            name="status"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    onValueChange={field.onChange}
                                    value={field.value}
                                >
                                    <SelectTrigger
                                        id="status"
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.values(
                                                TIME_ENTRY_STATUS
                                            ).map((val, idx) => (
                                                <SelectItem
                                                    key={idx}
                                                    value={val}
                                                >
                                                    {Capitalize(val)}
                                                </SelectItem>
                                            ))}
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

                    {/* task status - syncs with project manager */}
                    {taskId && <TaskStatusSync taskId={taskId} />}

                    {/* priority */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-card-foreground text-sm">
                            Priority
                        </Label>

                        <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border px-3 py-2">
                            <Controller
                                control={control}
                                name="isHighPriority"
                                render={({ field }) => (
                                    <Checkbox
                                        id="isHighPriority"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(Boolean(checked))
                                        }
                                    />
                                )}
                            />
                            <Label
                                htmlFor="isHighPriority"
                                className="text-sm font-medium"
                            >
                                High Priority
                            </Label>
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* description */}
            <GlassFormSection
                title="Description"
                description="Add any extra information here"
                icon={<Pencil className="size-5" />}
            >
                <div className="flex flex-col gap-2">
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
            </GlassFormSection>

            {/* add notes */}
            <AddNotes />

            {/* additional links */}
            <AdditionalLinks />
        </div>
    );
}
