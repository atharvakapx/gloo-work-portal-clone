import { formatNumber } from "@gloo-work-portal/utils/general";
import type React from "react";
import { GlassCard } from "../ui/glass";

type Props = {
    label: string;
    value: string | number;
    icon?: React.ReactNode;
};

export function CashflowCard({ label, value: rawValue, icon }: Props) {
    const value = Number(rawValue) || 0;
    const isNegative = value < 0;
    const absValue = Math.abs(value);

    return (
        <GlassCard className="flex w-full items-center justify-between gap-2">
            {/* label and value */}
            <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">{label}</h3>
                <p className="text-2xl font-bold">
                    {isNegative
                        ? `- $${formatNumber(absValue, true)}`
                        : `$${formatNumber(absValue, true)}`}
                </p>
            </div>

            {/* icon */}
            {icon}
        </GlassCard>
    );
}
