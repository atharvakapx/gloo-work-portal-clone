"use client";

import { useLeaveBalance } from "@/hooks/leaves";
import { LEAVE_TYPES } from "@gloo-work-portal/constants/db";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import {
    IconBeach,
    IconClock,
    IconFirstAidKit,
    IconHeart,
} from "@tabler/icons-react";

type LeaveBalanceCardsProps = {
    userId: string;
    year?: number;
};

const LEAVE_TYPE_CONFIG = {
    [LEAVE_TYPES.ANNUAL]: {
        label: "Annual Leave",
        icon: IconBeach,
        color: "text-blue-500",
        bgColor: "bg-blue-500/10",
    },
    [LEAVE_TYPES.MEDICAL]: {
        label: "Medical Leave",
        icon: IconFirstAidKit,
        color: "text-red-500",
        bgColor: "bg-red-500/10",
    },
    [LEAVE_TYPES.CHILDCARE]: {
        label: "Childcare Leave",
        icon: IconHeart,
        color: "text-pink-500",
        bgColor: "bg-pink-500/10",
    },
    [LEAVE_TYPES.COMPASSIONATE]: {
        label: "Compassionate Leave",
        icon: IconHeart,
        color: "text-purple-500",
        bgColor: "bg-purple-500/10",
    },
} as const;

type BalanceCardProps = {
    type: keyof typeof LEAVE_TYPE_CONFIG;
    used: string;
    pending: string;
    available: string;
    quota: string;
};

function BalanceCard({
    type,
    used,
    pending,
    available,
    quota,
}: BalanceCardProps) {
    const config = LEAVE_TYPE_CONFIG[type];
    const Icon = config.icon;

    return (
        <Card className="py-1">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-1 pt-2">
                <CardTitle className="text-xs font-medium">
                    {config.label}
                </CardTitle>
                <div className={`${config.bgColor} rounded-full p-1.5`}>
                    <Icon className={`h-3 w-3 ${config.color}`} />
                </div>
            </CardHeader>
            <CardContent className="pb-2">
                <div className="text-xl font-bold">
                    {available} / {quota}
                </div>
                <p className="text-muted-foreground text-xs">
                    {used} used, {pending} pending
                </p>
            </CardContent>
        </Card>
    );
}

function BalanceCardSkeleton() {
    return (
        <Card className="py-1">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-1 pt-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-6 rounded-full" />
            </CardHeader>
            <CardContent className="pb-2">
                <Skeleton className="mb-1 h-6 w-14" />
                <Skeleton className="h-3 w-28" />
            </CardContent>
        </Card>
    );
}

export function LeaveBalanceCards({ userId, year }: LeaveBalanceCardsProps) {
    const { data: balance, isLoading } = useLeaveBalance({ userId, year });

    if (isLoading) {
        return (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <BalanceCardSkeleton />
                <BalanceCardSkeleton />
                <BalanceCardSkeleton />
                <BalanceCardSkeleton />
            </div>
        );
    }

    if (!balance) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <BalanceCard
                type={LEAVE_TYPES.ANNUAL}
                used={balance.annualUsed}
                pending={balance.annualPending}
                available={balance.annualAvailable}
                quota={balance.annualQuota}
            />
            <BalanceCard
                type={LEAVE_TYPES.MEDICAL}
                used={balance.medicalUsed}
                pending={balance.medicalPending}
                available={balance.medicalAvailable}
                quota={balance.medicalQuota}
            />
            {(Number(balance.childcareQuota) > 0 ||
                Number(balance.childcareUsed) > 0) && (
                <BalanceCard
                    type={LEAVE_TYPES.CHILDCARE}
                    used={balance.childcareUsed}
                    pending={balance.childcarePending}
                    available={balance.childcareAvailable}
                    quota={balance.childcareQuota}
                />
            )}
            {(Number(balance.offInLieuQuota) > 0 ||
                Number(balance.offInLieuUsed) > 0) && (
                <Card className="py-1">
                    <CardHeader className="flex-row items-center justify-between space-y-0 pb-1 pt-2">
                        <CardTitle className="text-xs font-medium">
                            Off-in-Lieu
                        </CardTitle>
                        <div className="rounded-full bg-green-500/10 p-1.5">
                            <IconClock className="h-3 w-3 text-green-500" />
                        </div>
                    </CardHeader>
                    <CardContent className="pb-2">
                        <div className="text-xl font-bold">
                            {balance.offInLieuAvailable} /{" "}
                            {balance.offInLieuQuota}
                        </div>
                        <p className="text-muted-foreground text-xs">
                            {balance.offInLieuUsed} used,{" "}
                            {balance.offInLieuPending} pending (hours)
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
