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
    IconFirstAidKit,
    IconHeart,
    IconClock,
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
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    {config.label}
                </CardTitle>
                <div className={`${config.bgColor} rounded-full p-2`}>
                    <Icon className={`h-4 w-4 ${config.color}`} />
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">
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
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-8 rounded-full" />
            </CardHeader>
            <CardContent>
                <Skeleton className="mb-2 h-8 w-16" />
                <Skeleton className="h-3 w-32" />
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
            <BalanceCard
                type={LEAVE_TYPES.CHILDCARE}
                used={balance.childcareUsed}
                pending={balance.childcarePending}
                available={balance.childcareAvailable}
                quota={balance.childcareQuota}
            />
            <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Off-in-Lieu
                    </CardTitle>
                    <div className="rounded-full bg-green-500/10 p-2">
                        <IconClock className="h-4 w-4 text-green-500" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {balance.offInLieuBalance}
                    </div>
                    <p className="text-muted-foreground text-xs">
                        hours available
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
