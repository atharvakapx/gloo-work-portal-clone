import type { CampaignLog } from "@gloo-work-portal/api-types";
import { CAMPAIGN_LOG_TYPES } from "@gloo-work-portal/constants/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { format } from "date-fns";
import { DollarSign, User } from "lucide-react";
import { FaArrowRightLong } from "react-icons/fa6";
import { GlassCard } from "../ui/glass";

export function CampaignLogs({ logs }: { logs?: CampaignLog[] }) {
    if (!logs || logs.length === 0) {
        return (
            <div className="space-y-6">
                <h2 className="text-foreground text-2xl font-bold">
                    Campaign Logs
                </h2>
                <GlassCard className="text-muted-foreground p-6 text-center text-sm">
                    No activity logs available.
                </GlassCard>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <h2 className="text-foreground text-2xl font-bold">
                Campaign Logs
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {logs.map((log) => (
                    <GlassCard
                        key={log.id}
                        className="p-6 transition-all duration-300 hover:shadow-lg"
                    >
                        {/* Log type and timestamp row */}
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-foreground text-sm font-semibold">
                                {log.type === CAMPAIGN_LOG_TYPES.STATUS_CHANGE
                                    ? "Status Change"
                                    : "Spent Amount Change"}
                            </span>
                            <span className="text-muted-foreground text-xs">
                                {format(log.createdAt, "MMM d, yyyy h:mm a")}
                            </span>
                        </div>

                        {/* From → To display */}
                        {log.type === CAMPAIGN_LOG_TYPES.STATUS_CHANGE ? (
                            <div className="mb-4 flex items-center gap-2">
                                {log.statusFrom && (
                                    <>
                                        <StatusBadge status={log.statusFrom} />
                                        <FaArrowRightLong
                                            size={16}
                                            className="text-muted-foreground flex-shrink-0"
                                        />
                                    </>
                                )}
                                {log.statusTo && (
                                    <StatusBadge status={log.statusTo} />
                                )}
                            </div>
                        ) : (
                            <div className="mb-4 flex items-center gap-2">
                                <div className="text-muted-foreground flex items-center gap-1 text-sm">
                                    <DollarSign size={14} />
                                    <span className="font-semibold">
                                        $
                                        {formatNumber(
                                            log.spentAmountFrom || "0"
                                        )}
                                    </span>
                                </div>
                                <FaArrowRightLong
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <div className="text-primary flex items-center gap-1 text-sm font-semibold">
                                    <DollarSign size={14} />
                                    <span>
                                        $
                                        {formatNumber(log.spentAmountTo || "0")}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Changed By info */}
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <User size={14} className="text-primary" />
                            <span>
                                Changed by{" "}
                                <span className="text-foreground font-medium">
                                    {log.changedBy?.name || "Unknown User"}
                                </span>
                            </span>
                        </div>
                    </GlassCard>
                ))}
            </div>
        </div>
    );
}

// 🔖 Status Badge with consistent colors
function StatusBadge({ status }: { status: string }) {
    return (
        <span
            className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold capitalize",
                {
                    "border-yellow-200 bg-yellow-50 text-yellow-800":
                        status === "pending",
                    "border-blue-200 bg-blue-50 text-blue-800":
                        status === "active",
                    "border-orange-200 bg-orange-50 text-orange-800":
                        status === "on_hold",
                    "border-gray-200 bg-gray-50 text-gray-800":
                        status === "ended",
                }
            )}
        >
            {Capitalize(status.replace("_", " "))}
        </span>
    );
}
