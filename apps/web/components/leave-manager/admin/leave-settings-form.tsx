"use client";

import { useLeaveSettings, useUpdateLeaveSettings } from "@/hooks/leaves";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { useState, useEffect } from "react";

export function LeaveSettingsForm() {
    const { data: settings, isLoading, isError } = useLeaveSettings();
    const { mutateAsync: updateSettings, isPending } = useUpdateLeaveSettings();

    const [maxConcurrentLeaves, setMaxConcurrentLeaves] = useState(3);

    useEffect(() => {
        if (settings) {
            setMaxConcurrentLeaves(settings.maxConcurrentLeaves);
        }
    }, [settings]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const toast = new ToastNotification("update-settings");

        try {
            toast.loading("Updating settings");
            const response = await updateSettings({ maxConcurrentLeaves });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Settings updated successfully!");
        } catch (error) {
            toast.error("Failed to update settings", {
                description: getErrorMessage(error),
            });
        }
    }

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Concurrent Leave Limit</CardTitle>
                    <CardDescription>
                        Maximum number of employees that can be on leave at the
                        same time
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="maxConcurrent">
                            Maximum Concurrent Leaves
                        </Label>
                        <Input
                            id="maxConcurrent"
                            type="number"
                            min={1}
                            value={maxConcurrentLeaves}
                            onChange={(e) =>
                                setMaxConcurrentLeaves(
                                    parseInt(e.target.value) || 1
                                )
                            }
                        />
                        <p className="text-muted-foreground text-sm">
                            When this limit is reached, new leave applications
                            for those dates will be blocked.
                        </p>
                    </div>
                </CardContent>
            </Card>

            <Button type="submit" className="w-full" isLoading={isPending}>
                Save Settings
            </Button>
        </form>
    );
}
