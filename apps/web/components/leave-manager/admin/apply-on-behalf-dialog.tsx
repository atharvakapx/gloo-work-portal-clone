"use client";

import { FileUploader } from "@/components/upload/file-uploader";
import { useApplyOnBehalf } from "@/hooks/leaves";
import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import {
    HALF_DAY_PERIODS,
    LEAVE_TYPES,
    LEAVE_TYPES_REQUIRING_DOCUMENT,
    TIME_OFF_END_MAP,
    TIME_OFF_START_OPTIONS,
    UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import {
    Dialog,
    DialogContent,
    DialogDescription,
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
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createLeaveApplicationSchema,
    type CreateLeaveApplicationSchema,
} from "@gloo-work-portal/validators/leave";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

const LEAVE_TYPE_OPTIONS = [
    { value: LEAVE_TYPES.ANNUAL, label: "Annual Leave" },
    { value: LEAVE_TYPES.MEDICAL, label: "Medical Leave" },
    { value: LEAVE_TYPES.NO_PAY, label: "No Pay Leave" },
    { value: LEAVE_TYPES.COMPASSIONATE, label: "Compassionate Leave" },
    { value: LEAVE_TYPES.NATIONAL_SERVICE, label: "National Service Leave" },
    { value: LEAVE_TYPES.CHILDCARE, label: "Childcare Leave" },
    { value: LEAVE_TYPES.TIME_OFF, label: "Time Off" },
    { value: LEAVE_TYPES.OFF_IN_LIEU, label: "Off-in-Lieu" },
    { value: LEAVE_TYPES.OTHERS, label: "Others" },
];

type ApplyOnBehalfDialogProps = {
    open: boolean;
    onClose: () => void;
};

export function ApplyOnBehalfDialog({
    open,
    onClose,
}: ApplyOnBehalfDialogProps) {
    const [userSearch, setUserSearch] = useState("");
    const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
    const [selectedUser, setSelectedUser] = useState<{
        id: string;
        label: string;
    } | null>(null);

    const { data: searchResults, isLoading: isSearching } = useSearchUsers(
        { q: debouncedUserSearch },
        debouncedUserSearch.length >= 2
    );
    const { mutateAsync: applyOnBehalf, isPending } = useApplyOnBehalf();

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedUserSearch(userSearch);
        }, 300);
        return () => clearTimeout(timer);
    }, [userSearch]);

    const userOptions = useMemo(() => {
        const searchOptions = (searchResults ?? []).map((u) => ({
            value: u.id,
            label: u.name || "Unknown",
        }));

        if (
            selectedUser &&
            !searchOptions.some((o) => o.value === selectedUser.id)
        ) {
            return [
                { value: selectedUser.id, label: selectedUser.label },
                ...searchOptions,
            ];
        }

        return searchOptions;
    }, [searchResults, selectedUser]);

    const {
        control,
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors },
    } = useForm<CreateLeaveApplicationSchema>({
        resolver: zodResolver(createLeaveApplicationSchema),
        defaultValues: {
            userId: "",
            leaveType: LEAVE_TYPES.ANNUAL,
            isHalfDay: false,
            startDate: toUTCDateOnlyISOString(new Date()),
            endDate: toUTCDateOnlyISOString(new Date()),
        },
    });

    const selectedUserId = watch("userId");
    const leaveType = watch("leaveType");
    const isHalfDay = watch("isHalfDay");
    const startTime = watch("startTime");
    const isTimeOff = leaveType === LEAVE_TYPES.TIME_OFF;
    const isOthers = leaveType === LEAVE_TYPES.OTHERS;
    const requiresDocument = LEAVE_TYPES_REQUIRING_DOCUMENT.includes(
        leaveType as (typeof LEAVE_TYPES_REQUIRING_DOCUMENT)[number]
    );

    async function onSubmit(data: CreateLeaveApplicationSchema) {
        const toast = new ToastNotification("apply-on-behalf");

        try {
            toast.loading("Submitting leave application");
            const response = await applyOnBehalf(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application submitted successfully!");
            reset();
            setUserSearch("");
            setSelectedUser(null);
            onClose();
        } catch (error) {
            toast.error("Failed to submit leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    function handleClose() {
        reset();
        setUserSearch("");
        setSelectedUser(null);
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Apply Leave on Behalf</DialogTitle>
                    <DialogDescription>
                        Submit a leave application for a team member.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-4 pt-2"
                >
                    {/* User Selection */}
                    <div className="space-y-2">
                        <Label>Select User</Label>
                        <Combobox
                            options={userOptions}
                            value={selectedUserId}
                            onChange={(val) => {
                                setValue("userId", val);
                                const picked = (searchResults ?? []).find(
                                    (u) => u.id === val
                                );
                                if (picked) {
                                    setSelectedUser({
                                        id: picked.id,
                                        label: picked.name || "Unknown",
                                    });
                                } else if (!val) {
                                    setSelectedUser(null);
                                }
                            }}
                            onSearchChange={setUserSearch}
                            searchValue={userSearch}
                            loading={isSearching}
                            placeholder="Search user..."
                        />
                        {errors.userId && (
                            <p className="text-sm text-red-500">
                                {errors.userId.message}
                            </p>
                        )}
                    </div>

                    {/* Leave Type */}
                    <div className="space-y-2">
                        <Label>Leave Type</Label>
                        <Controller
                            control={control}
                            name="leaveType"
                            render={({ field }) => (
                                <Select
                                    value={field.value}
                                    onValueChange={(val) => {
                                        field.onChange(val);
                                        if (val !== LEAVE_TYPES.TIME_OFF) {
                                            setValue("startTime", undefined);
                                            setValue("endTime", undefined);
                                        }
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select leave type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {LEAVE_TYPE_OPTIONS.map((option) => (
                                            <SelectItem
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    {/* Date / Time Fields */}
                    {isTimeOff ? (
                        <div className="space-y-4">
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
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Start Time</Label>
                                    <Controller
                                        control={control}
                                        name="startTime"
                                        render={({ field }) => (
                                            <Select
                                                value={field.value}
                                                onValueChange={(val) => {
                                                    field.onChange(val);
                                                    setValue(
                                                        "endTime",
                                                        TIME_OFF_END_MAP[val]
                                                    );
                                                }}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Start time" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {TIME_OFF_START_OPTIONS.map(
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
                                    <div className="border-input bg-muted text-muted-foreground flex h-9 w-fit items-center rounded-md border px-3 text-sm">
                                        {startTime
                                            ? TIME_OFF_END_MAP[startTime]
                                            : "—"}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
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
                                        <p className="text-sm text-red-500">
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
                                        <p className="text-sm text-red-500">
                                            {errors.endDate.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                <Controller
                                    control={control}
                                    name="isHalfDay"
                                    render={({ field }) => (
                                        <Checkbox
                                            id="applyOnBehalf-isHalfDay"
                                            checked={field.value}
                                            onCheckedChange={(checked) => {
                                                field.onChange(
                                                    Boolean(checked)
                                                );
                                                if (!checked) {
                                                    setValue(
                                                        "halfDayPeriod",
                                                        undefined
                                                    );
                                                }
                                            }}
                                        />
                                    )}
                                />
                                <Label htmlFor="applyOnBehalf-isHalfDay">
                                    Half Day
                                </Label>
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
                                </div>
                            )}
                        </div>
                    )}

                    {/* Others Description */}
                    {isOthers && (
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                                {...register("othersDescription")}
                                placeholder="Describe the leave reason..."
                                rows={3}
                            />
                        </div>
                    )}

                    {/* Reason */}
                    <div className="space-y-2">
                        <Label>Reason (Optional)</Label>
                        <Textarea
                            {...register("reason")}
                            placeholder="Optional reason or notes..."
                            rows={2}
                        />
                    </div>

                    {/* Document Upload */}
                    {requiresDocument && (
                        <div className="space-y-2">
                            <Label>Supporting Documents</Label>
                            <Controller
                                control={control}
                                name="documentIds"
                                render={({ field }) => (
                                    <FileUploader
                                        type={UPLOAD_TYPES.LEAVE_DOCUMENT}
                                        maxSizeInMB={20}
                                        maxFiles={5}
                                        onUploadedIds={(ids) =>
                                            field.onChange(ids)
                                        }
                                        fileAcceptTypes="image/*,application/pdf"
                                    />
                                )}
                            />
                        </div>
                    )}

                    <Button
                        type="submit"
                        className="w-full"
                        isLoading={isPending}
                        disabled={!selectedUserId}
                    >
                        Submit Leave Application
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
