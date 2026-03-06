"use client";

import { FileUploader } from "@/components/upload/file-uploader";
import type { LeaveApplication } from "@gloo-work-portal/api-types";
import {
    HALF_DAY_PERIODS,
    LEAVE_TYPES,
    LEAVE_TYPES_REQUIRING_DOCUMENT,
    UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import {
    updateLeaveApplicationSchema,
    type UpdateLeaveApplicationSchema,
} from "@gloo-work-portal/validators/leave";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

const LEAVE_TYPE_LABELS: Record<string, string> = {
    [LEAVE_TYPES.ANNUAL]: "Annual Leave",
    [LEAVE_TYPES.MEDICAL]: "Medical Leave",
    [LEAVE_TYPES.CHILDCARE]: "Childcare Leave",
    [LEAVE_TYPES.COMPASSIONATE]: "Compassionate Leave",
    [LEAVE_TYPES.NATIONAL_SERVICE]: "National Service Leave",
    [LEAVE_TYPES.NO_PAY]: "No Pay Leave",
    [LEAVE_TYPES.TIME_OFF]: "Time Off",
    [LEAVE_TYPES.OFF_IN_LIEU]: "Off-in-Lieu",
    [LEAVE_TYPES.OTHERS]: "Others",
};

const TIME_OPTIONS = ["09:30", "11:30", "13:30", "15:30", "17:30"];

type EditLeaveApplicationDialogProps = {
    open: boolean;
    onClose: () => void;
    application: LeaveApplication;
    onSubmit: (data: UpdateLeaveApplicationSchema) => Promise<void>;
    isLoading: boolean;
};

export function EditLeaveApplicationDialog({
    open,
    onClose,
    application,
    onSubmit,
    isLoading,
}: EditLeaveApplicationDialogProps) {
    const isTimeOff = application.leaveType === LEAVE_TYPES.TIME_OFF;
    const isOthers = application.leaveType === LEAVE_TYPES.OTHERS;
    const requiresDocument = LEAVE_TYPES_REQUIRING_DOCUMENT.includes(
        application.leaveType as (typeof LEAVE_TYPES_REQUIRING_DOCUMENT)[number]
    );

    const {
        control,
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, isDirty },
    } = useForm<UpdateLeaveApplicationSchema>({
        resolver: zodResolver(updateLeaveApplicationSchema),
        defaultValues: {
            startDate: application.startDate,
            endDate: application.endDate,
            startTime: application.startTime ?? undefined,
            endTime: application.endTime ?? undefined,
            isHalfDay: application.isHalfDay,
            halfDayPeriod: application.halfDayPeriod ?? undefined,
            reason: application.reason ?? undefined,
            othersDescription: application.othersDescription ?? undefined,
        },
    });

    const isHalfDay = watch("isHalfDay");

    async function handleFormSubmit(data: UpdateLeaveApplicationSchema) {
        await onSubmit(data);
    }

    return (
        <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit Leave Application</DialogTitle>
                    <DialogDescription>
                        Update the details of this leave application. Only
                        pending applications can be edited.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit(handleFormSubmit)}
                    className="space-y-4"
                >
                    {/* Leave Type Display (not editable) */}
                    <div className="space-y-2">
                        <Label>Leave Type</Label>
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary">
                                {LEAVE_TYPE_LABELS[application.leaveType]}
                            </Badge>
                            <span className="text-muted-foreground text-sm">
                                (cannot be changed)
                            </span>
                        </div>
                    </div>

                    {isTimeOff ? (
                        <>
                            {/* Time Off - Single Date */}
                            <div className="space-y-2">
                                <Label>Date</Label>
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
                                                    ? toUTCDateOnlyISOString(
                                                          date
                                                      )
                                                    : "";
                                                field.onChange(iso);
                                                setValue("endDate", iso);
                                            }}
                                        />
                                    )}
                                />
                            </div>

                            {/* Time Selection */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Start Time</Label>
                                    <Controller
                                        control={control}
                                        name="startTime"
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Start time" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {TIME_OPTIONS.map(
                                                        (time) => (
                                                            <SelectItem
                                                                key={time}
                                                                value={time}
                                                            >
                                                                {time}
                                                            </SelectItem>
                                                        )
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>End Time</Label>
                                    <Controller
                                        control={control}
                                        name="endTime"
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="End time" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {TIME_OPTIONS.map(
                                                        (time) => (
                                                            <SelectItem
                                                                key={time}
                                                                value={time}
                                                            >
                                                                {time}
                                                            </SelectItem>
                                                        )
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                            </div>
                            {errors.startTime && (
                                <p className="text-sm text-red-500">
                                    {errors.startTime.message}
                                </p>
                            )}
                        </>
                    ) : (
                        <>
                            {/* Regular Leave - Date Range */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Start Date</Label>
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
                                                        ? toUTCDateOnlyISOString(
                                                              date
                                                          )
                                                        : "";
                                                    field.onChange(iso);
                                                }}
                                            />
                                        )}
                                    />
                                    {errors.startDate && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {errors.startDate.message}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label>End Date</Label>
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
                                                        ? toUTCDateOnlyISOString(
                                                              date
                                                          )
                                                        : "";
                                                    field.onChange(iso);
                                                }}
                                            />
                                        )}
                                    />
                                    {errors.endDate && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {errors.endDate.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Half Day */}
                            <div className="flex items-center space-x-2">
                                <Controller
                                    control={control}
                                    name="isHalfDay"
                                    render={({ field }) => (
                                        <Checkbox
                                            id="isHalfDay"
                                            checked={field.value}
                                            onCheckedChange={(checked) =>
                                                field.onChange(Boolean(checked))
                                            }
                                        />
                                    )}
                                />
                                <Label htmlFor="isHalfDay">Half Day</Label>
                            </div>

                            {isHalfDay && (
                                <div className="space-y-2">
                                    <Label>Half Day Period</Label>
                                    <Controller
                                        control={control}
                                        name="halfDayPeriod"
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select period" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem
                                                        value={
                                                            HALF_DAY_PERIODS.MORNING
                                                        }
                                                    >
                                                        Morning
                                                    </SelectItem>
                                                    <SelectItem
                                                        value={
                                                            HALF_DAY_PERIODS.AFTERNOON
                                                        }
                                                    >
                                                        Afternoon
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                    {errors.halfDayPeriod && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {errors.halfDayPeriod.message}
                                        </p>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Others Description */}
                    {isOthers && (
                        <div className="space-y-2">
                            <Label>Leave Description</Label>
                            <Textarea
                                {...register("othersDescription")}
                                placeholder="Describe your leave reason..."
                                rows={3}
                            />
                            {errors.othersDescription && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.othersDescription.message}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Reason */}
                    <div className="space-y-2">
                        <Label>Reason (Optional)</Label>
                        <Textarea
                            {...register("reason")}
                            placeholder="Optional reason or notes..."
                            rows={3}
                        />
                    </div>

                    {/* Supporting Document Upload */}
                    {requiresDocument && (
                        <div className="space-y-2">
                            <Label>Supporting Documents (Optional)</Label>
                            <FileUploader
                                type={UPLOAD_TYPES.LEAVE_DOCUMENT}
                                maxSizeInMB={20}
                                maxFiles={5}
                                defaultItems={application.documents.map(
                                    (d) => ({
                                        id: d.upload.id,
                                        url: d.upload.url,
                                    })
                                )}
                                onUploadedIds={(ids) =>
                                    setValue("documentIds", ids, {
                                        shouldDirty: true,
                                    })
                                }
                                onRemovedDefaultIds={(ids) =>
                                    setValue("removeDocumentIds", ids, {
                                        shouldDirty: true,
                                    })
                                }
                                fileAcceptTypes="image/*,application/pdf"
                            />
                            {errors.documentIds && (
                                <p className="text-sm text-red-500">
                                    {errors.documentIds.message}
                                </p>
                            )}
                        </div>
                    )}

                    <DialogFooter className="pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            isLoading={isLoading}
                            disabled={!isDirty}
                        >
                            Update Application
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
