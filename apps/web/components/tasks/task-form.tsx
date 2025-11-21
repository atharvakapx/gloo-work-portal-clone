import { AdditionalLinks } from "@/components/leads/additional-links";
import { SelectUsers } from "@/components/shared/select-users";
import type { Task } from "@gloo-work-portal/api-types";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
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

export function TaskForm({
    defaultData,
}: {
    defaultData?: Task;
    projectId: string;
}) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
    } = useFormContext();

    return (
        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
            {/* Title */}
            <div className="col-span-2 flex w-full flex-col gap-2">
                <Label htmlFor="title">Task Title *</Label>
                <Input
                    id="title"
                    {...register("title")}
                    placeholder="Enter task title"
                    defaultValue={defaultData?.title ?? ""}
                />

                {errors.title && (
                    <p className="text-sm text-red-500">
                        {errors.title.message as string}
                    </p>
                )}
            </div>

            {/* Description */}
            <div className="col-span-2 flex w-full flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    {...register("description")}
                    placeholder="Enter task description"
                    defaultValue={defaultData?.description ?? ""}
                    rows={4}
                />

                {errors.description && (
                    <p className="text-sm text-red-500">
                        {errors.description.message as string}
                    </p>
                )}
            </div>

            {/* Status */}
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
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(TASK_STATUS).map(
                                        (val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(
                                                    val.replace("_", " ")
                                                )}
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

            {/* Is Urgent */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="isUrgent" className="mb-1">
                    Priority
                </Label>
                <div className="flex items-center space-x-2">
                    <Controller
                        name="isUrgent"
                        control={control}
                        render={({ field }) => (
                            <Checkbox
                                id="isUrgent"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                            />
                        )}
                    />
                    <Label
                        htmlFor="isUrgent"
                        className="text-foreground cursor-pointer text-sm font-medium"
                    >
                        Mark as Urgent
                    </Label>
                </div>
            </div>

            {/* Start Date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="startDate">Start Date *</Label>
                <Controller
                    name="startDate"
                    control={control}
                    render={({ field }) => (
                        <DatePicker
                            selected={
                                field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                                if (date) {
                                    const isoString =
                                        toUTCDateOnlyISOString(date);
                                    field.onChange(isoString);
                                    setValue("startDate", isoString);
                                }
                            }}
                        />
                    )}
                />

                {errors.startDate && (
                    <p className="text-sm text-red-500">
                        {errors.startDate.message as string}
                    </p>
                )}
            </div>

            {/* Due Date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="dueDate">Due Date *</Label>
                <Controller
                    name="dueDate"
                    control={control}
                    render={({ field }) => (
                        <DatePicker
                            selected={
                                field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                                if (date) {
                                    const isoString =
                                        toUTCDateOnlyISOString(date);
                                    field.onChange(isoString);
                                    setValue("dueDate", isoString);
                                }
                            }}
                        />
                    )}
                />

                {errors.dueDate && (
                    <p className="text-sm text-red-500">
                        {errors.dueDate.message as string}
                    </p>
                )}
            </div>

            {/* Assignees */}
            <div className="col-span-2 flex w-full flex-col gap-2">
                <Label htmlFor="assignees">Assignees</Label>
                <SelectUsers
                    onValueChange={(value) => setValue("assignees", value)}
                    defaultValue={
                        defaultData?.assignees?.map((a) => a.id) ?? []
                    }
                />

                {errors.assignees && (
                    <p className="text-sm text-red-500">
                        {errors.assignees.message as string}
                    </p>
                )}
            </div>

            {/* Additional Links */}
            <div className="col-span-2">
                <AdditionalLinks />
            </div>
        </div>
    );
}
