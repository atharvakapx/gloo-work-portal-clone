"use client";

import { useLeaveBalance, useSetLeaveQuota } from "@/hooks/leaves";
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
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";

type UserLeaveSettingsProps = {
    userId: string;
};

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

type LeaveTypeConfig = {
    key: string;
    label: string;
    quotaField:
        | "annualQuota"
        | "medicalQuota"
        | "childcareQuota"
        | "compassionateQuota"
        | "offInLieuQuota";
    usedField: string;
    pendingField: string;
    availableField: string;
    unit?: string;
};

const LEAVE_TYPES_CONFIG: LeaveTypeConfig[] = [
    {
        key: "annual",
        label: "Annual Leave",
        quotaField: "annualQuota",
        usedField: "annualUsed",
        pendingField: "annualPending",
        availableField: "annualAvailable",
    },
    {
        key: "medical",
        label: "Medical Leave",
        quotaField: "medicalQuota",
        usedField: "medicalUsed",
        pendingField: "medicalPending",
        availableField: "medicalAvailable",
    },
    {
        key: "childcare",
        label: "Childcare Leave",
        quotaField: "childcareQuota",
        usedField: "childcareUsed",
        pendingField: "childcarePending",
        availableField: "childcareAvailable",
    },
    {
        key: "compassionate",
        label: "Compassionate Leave",
        quotaField: "compassionateQuota",
        usedField: "compassionateUsed",
        pendingField: "compassionatePending",
        availableField: "compassionateAvailable",
    },
    {
        key: "offInLieu",
        label: "Off-in-Lieu (Hours)",
        quotaField: "offInLieuQuota",
        usedField: "offInLieuUsed",
        pendingField: "offInLieuPending",
        availableField: "offInLieuAvailable",
        unit: "hrs",
    },
];

export function UserLeaveSettings({ userId }: UserLeaveSettingsProps) {
    const [year, setYear] = useState(CURRENT_YEAR);
    const [annualQuota, setAnnualQuota] = useState("");
    const [medicalQuota, setMedicalQuota] = useState("");
    const [childcareQuota, setChildcareQuota] = useState("");
    const [compassionateQuota, setCompassionateQuota] = useState("");
    const [offInLieuQuota, setOffInLieuQuota] = useState("0");

    const { data: balance, isLoading } = useLeaveBalance({ userId, year });
    const { mutateAsync: setQuota, isPending: isSaving } = useSetLeaveQuota();

    useEffect(() => {
        if (balance) {
            setAnnualQuota(balance.annualQuota);
            setMedicalQuota(balance.medicalQuota);
            setChildcareQuota(balance.childcareQuota);
            setCompassionateQuota(balance.compassionateQuota);
            setOffInLieuQuota(balance.offInLieuQuota ?? "0");
        } else {
            setAnnualQuota("0");
            setMedicalQuota("0");
            setChildcareQuota("0");
            setCompassionateQuota("0");
            setOffInLieuQuota("0");
        }
    }, [balance]);

    const quotaValues: Record<string, string> = {
        annualQuota,
        medicalQuota,
        childcareQuota,
        compassionateQuota,
        offInLieuQuota,
    };

    const setters: Record<string, (v: string) => void> = {
        annualQuota: setAnnualQuota,
        medicalQuota: setMedicalQuota,
        childcareQuota: setChildcareQuota,
        compassionateQuota: setCompassionateQuota,
        offInLieuQuota: setOffInLieuQuota,
    };

    async function handleSave() {
        const toast = new ToastNotification("set-leave-quota");

        try {
            toast.loading("Saving leave quotas");
            const response = await setQuota({
                userId,
                year,
                annualQuota: parseFloat(annualQuota) || 0,
                medicalQuota: parseFloat(medicalQuota) || 0,
                childcareQuota: parseFloat(childcareQuota) || 0,
                compassionateQuota: parseFloat(compassionateQuota) || 0,
                offInLieuQuota: parseFloat(offInLieuQuota) || 0,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave quotas saved successfully!");
        } catch (error) {
            toast.error("Failed to save leave quotas", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className="bg-card/50 border-border/50 w-full rounded-2xl border p-6 shadow-lg backdrop-blur-sm">
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <CalendarDays className="size-4" />
                    </div>
                    <h2 className="text-card-foreground text-xl font-bold">
                        Leave Settings
                    </h2>
                </div>

                <Select
                    value={year.toString()}
                    onValueChange={(v) => setYear(parseInt(v, 10))}
                >
                    <SelectTrigger className="w-[120px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {YEAR_OPTIONS.map((y) => (
                            <SelectItem key={y} value={y.toString()}>
                                {y}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {isLoading ? (
                <div className="space-y-4">
                    {LEAVE_TYPES_CONFIG.map((lt) => (
                        <Skeleton key={lt.key} className="h-20 w-full" />
                    ))}
                </div>
            ) : (
                <div className="space-y-4">
                    {LEAVE_TYPES_CONFIG.map((lt) => {
                        const balanceRecord = balance as unknown as
                            | Record<string, string>
                            | undefined;
                        const used = balanceRecord?.[lt.usedField] ?? "0.00";
                        const pending =
                            balanceRecord?.[lt.pendingField] ?? "0.00";
                        const available =
                            balanceRecord?.[lt.availableField] ?? "0.00";

                        return (
                            <div
                                key={lt.key}
                                className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <Label className="text-sm font-semibold">
                                        {lt.label}
                                    </Label>
                                </div>
                                <div className="grid grid-cols-4 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground text-xs">
                                            Quota
                                            {lt.unit ? ` (${lt.unit})` : ""}
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            value={quotaValues[lt.quotaField]}
                                            onChange={(e) =>
                                                setters[lt.quotaField](
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground text-xs">
                                            Used{lt.unit ? ` (${lt.unit})` : ""}
                                        </Label>
                                        <div className="bg-muted/50 flex h-9 items-center rounded-md px-3 text-sm">
                                            {used}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground text-xs">
                                            Pending
                                            {lt.unit ? ` (${lt.unit})` : ""}
                                        </Label>
                                        <div className="bg-muted/50 flex h-9 items-center rounded-md px-3 text-sm">
                                            {pending}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground text-xs">
                                            Available
                                            {lt.unit ? ` (${lt.unit})` : ""}
                                        </Label>
                                        <div className="bg-muted/50 flex h-9 items-center rounded-md px-3 text-sm">
                                            {available}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    <Button
                        onClick={handleSave}
                        isLoading={isSaving}
                        className="w-full"
                    >
                        Save Quotas
                    </Button>
                </div>
            )}
        </div>
    );
}
