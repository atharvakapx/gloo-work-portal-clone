import type { LeadLog } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { format } from "date-fns";
import { User } from "lucide-react";
import { FaArrowRightLong } from "react-icons/fa6";
import { GlassCard } from "../ui/glass";

export function LeadLogs({ logs }: { logs?: LeadLog[] }) {
    if (!logs || logs.length === 0) {
        return (
            <div className="space-y-6">
                <h2 className="text-foreground text-2xl font-bold">
                    Lead Logs
                </h2>
                <GlassCard className="text-muted-foreground p-6 text-center text-sm">
                    No activity logs available.
                </GlassCard>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <h2 className="text-foreground text-2xl font-bold">Lead Logs</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {logs.map((log) => (
                    <GlassCard
                        key={log.id}
                        className="p-6 transition-all duration-300 hover:shadow-lg"
                    >
                        {/* Status transition row */}
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-foreground text-sm font-semibold">
                                Status Change
                            </span>
                            <span className="text-muted-foreground text-xs">
                                {format(log.createdAt, "MMM d, yyyy h:mm a")}
                            </span>
                        </div>

                        {/* From → To badges */}
                        <div className="mb-4 flex items-center gap-2">
                            <StatusBadge status={log.statusFrom} />
                            <FaArrowRightLong
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <StatusBadge status={log.statusTo} />
                        </div>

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
                    "border-blue-200 bg-blue-50 text-blue-800":
                        status === "new",
                    "border-yellow-200 bg-yellow-50 text-yellow-800":
                        status === "qualified",
                    "border-purple-200 bg-purple-50 text-purple-800":
                        status === "in_progress",
                    "border-orange-200 bg-orange-50 text-orange-800":
                        status === "with_client",
                    "border-green-200 bg-green-50 text-green-800":
                        status === "won",
                    "border-red-200 bg-red-50 text-red-800": status === "lost",
                    "border-gray-200 bg-gray-50 text-gray-800":
                        status === "ghosted",
                }
            )}
        >
            {Capitalize(status.replace("_", " "))}
        </span>
    );
}
