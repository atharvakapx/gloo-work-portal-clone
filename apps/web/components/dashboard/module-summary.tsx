"use client";

import { useUserProjects } from "@/hooks/projects/useUserProjects";
import { usePendingResponseRequests } from "@/hooks/task-submissions/usePendingResponseRequests";
import { useLeaveBalance } from "@/hooks/leaves/useLeaveBalance";
import type { Project } from "@gloo-work-portal/api-types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Calendar, FolderOpen, MessageSquare, TrendingUp } from "lucide-react";
import Link from "next/link";

type ModuleSummaryProps = {
    userId: string;
};

type StatCardProps = {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    href: string;
    description?: string;
};

function StatCard({ title, value, icon, href, description }: StatCardProps) {
    return (
        <Link
            href={href}
            className="bg-muted/50 hover:bg-muted flex items-center gap-4 rounded-lg p-4 transition-colors"
        >
            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                {icon}
            </div>
            <div className="flex flex-col">
                <span className="text-muted-foreground text-xs font-medium">
                    {title}
                </span>
                <span className="text-foreground text-lg font-bold">
                    {value}
                </span>
                {description && (
                    <span className="text-muted-foreground text-xs">
                        {description}
                    </span>
                )}
            </div>
        </Link>
    );
}

export function ModuleSummary({ userId }: ModuleSummaryProps) {
    const { data: projectsData, isLoading: projectsLoading } = useUserProjects({
        userId,
        limit: "100",
    });

    const { data: responseRequests, isLoading: requestsLoading } =
        usePendingResponseRequests({ userId });

    const { data: leaveBalance, isLoading: leaveLoading } = useLeaveBalance({
        userId,
    });

    // Flatten pages from infinite query
    const allProjects: Project[] =
        projectsData?.pages?.flatMap((page) => page.projects) ?? [];
    const activeProjects = allProjects.filter(
        (p) => p.status === "active"
    ).length;
    const pendingRequests = responseRequests?.length ?? 0;
    const remainingLeave = parseFloat(leaveBalance?.annualAvailable ?? "0");

    const isLoading = projectsLoading || requestsLoading || leaveLoading;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <TrendingUp className="size-5" />
                    Quick Overview
                </CardTitle>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="text-muted-foreground animate-pulse">
                        Loading…
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        <StatCard
                            title="Active Projects"
                            value={activeProjects}
                            icon={<FolderOpen className="size-5" />}
                            href="/dashboard/projects"
                            description="Currently working on"
                        />

                        <StatCard
                            title="Response Requests"
                            value={pendingRequests}
                            icon={<MessageSquare className="size-5" />}
                            href="/dashboard/time-manager?view=queue"
                            description="Pending responses"
                        />

                        <StatCard
                            title="Leave Balance"
                            value={`${remainingLeave} days`}
                            icon={<Calendar className="size-5" />}
                            href="/dashboard/leave-manager"
                            description="Available leave"
                        />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
