"use client";

import { FileUploader } from "@/components/upload/file-uploader";
import { useCreateLeaveApplication } from "@/hooks/leaves";
import { useSession } from "@/lib/auth";
import {
    HALF_DAY_PERIODS,
    LEAVE_TYPES,
    LEAVE_TYPES_REQUIRING_DOCUMENT,
    UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Label } from "@gloo-work-portal/ui/components/label";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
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
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

const LEAVE_TYPE_OPTIONS = [
    { value: LEAVE_TYPES.ANNUAL, label: "Annual Leave" },
    { value: LEAVE_TYPES.MEDICAL, label: "Medical Leave" },
    { value: LEAVE_TYPES.NO_PAY, label: "No Pay Leave" },
    { value: LEAVE_TYPES.COMPASSIONATE, label: "Compassionate Leave" },
    { value: LEAVE_TYPES.NATIONAL_SERVICE, label: "National Service Leave" },
    { value: LEAVE_TYPES.CHILDCARE, label: "Childcare Leave" },
    { value: LEAVE_TYPES.TIME_OFF, label: "Time Off" },
    { value: LEAVE_TYPES.OTHERS, label: "Others" },
];

const TIME_OPTIONS = ["09:30", "11:30", "13:30", "15:30", "17:30"];

export function LeaveApplicationForm() {
    const router = useRouter();
    const { data: session, isPending: isSessionLoading } = useSession();
    const { mutateAsync, isPending } = useCreateLeaveApplication();

    const {
        control,
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm<CreateLeaveApplicationSchema>({
        resolver: zodResolver(createLeaveApplicationSchema),
        defaultValues: {
            userId: session?.user.id || "",
            leaveType: LEAVE_TYPES.ANNUAL,
            isHalfDay: false,
            startDate: toUTCDateOnlyISOString(new Date()),
            endDate: toUTCDateOnlyISOString(new Date()),
        },
    });

    if (isSessionLoading) {
        return <PageLoading />;
    }

    if (!session?.user) {
        return null;
    }

    const leaveType = watch("leaveType");
    const isHalfDay = watch("isHalfDay");
    const isTimeOff = leaveType === LEAVE_TYPES.TIME_OFF;
    const isOthers = leaveType === LEAVE_TYPES.OTHERS;
    const requiresDocument = LEAVE_TYPES_REQUIRING_DOCUMENT.includes(
        leaveType as (typeof LEAVE_TYPES_REQUIRING_DOCUMENT)[number]
    );

    async function onSubmit(data: CreateLeaveApplicationSchema) {
        const toast = new ToastNotification("leave-application");

        if (!session?.user?.id) {
            toast.error("Session expired", {
                description: "Please refresh the page and try again.",
            });
            return;
        }

        try {
            toast.loading("Submitting leave application");

            const response = await mutateAsync({
                ...data,
                userId: session.user.id,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application submitted successfully!");
            router.push("/dashboard/leave-manager/applications");
        } catch (error) {
            console.error(error);
            toast.error("Failed to submit leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Leave Type</CardTitle>
                    <CardDescription>
                        Select the type of leave you want to apply for
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Controller
                        control={control}
                        name="leaveType"
                        render={({ field }) => (
                            <Select
                                value={field.value}
                                onValueChange={field.onChange}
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
                    {errors.leaveType && (
                        <p className="mt-2 text-sm text-red-500">
                            {errors.leaveType.message}
                        </p>
                    )}
                </CardContent>
            </Card>

            {isTimeOff ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Time Off Details</CardTitle>
                        <CardDescription>
                            Select date and time blocks (2-hour blocks between
                            9:30am - 6:30pm)
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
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
                                                ? toUTCDateOnlyISOString(date)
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
                                            onValueChange={field.onChange}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Start time" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TIME_OPTIONS.map((time) => (
                                                    <SelectItem
                                                        key={time}
                                                        value={time}
                                                    >
                                                        {time}
                                                    </SelectItem>
                                                ))}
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
                                                {TIME_OPTIONS.map((time) => (
                                                    <SelectItem
                                                        key={time}
                                                        value={time}
                                                    >
                                                        {time}
                                                    </SelectItem>
                                                ))}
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
                        {errors.endTime && (
                            <p className="text-sm text-red-500">
                                {errors.endTime.message}
                            </p>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Leave Duration</CardTitle>
                        <CardDescription>
                            Select the dates for your leave
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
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
                    </CardContent>
                </Card>
            )}

            {isOthers && (
                <Card>
                    <CardHeader>
                        <CardTitle>Additional Details</CardTitle>
                        <CardDescription>
                            Please provide details for your leave request
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            {...register("othersDescription")}
                            placeholder="Describe your leave reason..."
                            rows={4}
                        />
                        {errors.othersDescription && (
                            <p className="mt-2 text-sm text-red-500">
                                {errors.othersDescription.message}
                            </p>
                        )}
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Reason (Optional)</CardTitle>
                    <CardDescription>
                        Add any additional notes for your leave application
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Textarea
                        {...register("reason")}
                        placeholder="Optional reason or notes..."
                        rows={3}
                    />
                </CardContent>
            </Card>

            {requiresDocument && (
                <Card>
                    <CardHeader>
                        <CardTitle>Supporting Document</CardTitle>
                        <CardDescription>
                            Upload supporting documentation for{" "}
                            {leaveType.replace("_", " ")} leave (optional)
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Controller
                            control={control}
                            name="documentIds"
                            render={({ field }) => (
                                <FileUploader
                                    type={UPLOAD_TYPES.LEAVE_DOCUMENT}
                                    maxSizeInMB={20}
                                    onUploaded={(id) => {
                                        const currentIds = field.value || [];
                                        field.onChange([...currentIds, id]);
                                    }}
                                    fileAcceptTypes="image/*,application/pdf"
                                />
                            )}
                        />
                        {errors.documentIds && (
                            <p className="mt-2 text-sm text-red-500">
                                {errors.documentIds.message}
                            </p>
                        )}
                    </CardContent>
                </Card>
            )}

            <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={isPending}
            >
                Submit Leave Application
            </Button>
        </form>
    );
}
