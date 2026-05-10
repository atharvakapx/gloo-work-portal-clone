"use client";

import { useDisconnectGoogleCalendar } from "@/hooks/calendar/useDisconnectGoogleCalendar";
import { useGoogleCalendarStatus } from "@/hooks/calendar/useGoogleCalendarStatus";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

type StatusValue = "active" | "paused" | "error" | "disconnected" | null;

function getStatusPill(status: StatusValue): {
    label: string;
    className: string;
} {
    if (status === "error") {
        return {
            label: "Error",
            className:
                "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
        };
    }
    if (status === "paused") {
        return {
            label: "Syncing…",
            className:
                "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        };
    }
    if (status === "active") {
        return {
            label: "Synced",
            className:
                "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        };
    }
    return {
        label: "Disconnected",
        className: "bg-muted text-muted-foreground border-border",
    };
}

function formatLastSynced(lastSyncedAt: Date | string | null): string {
    if (!lastSyncedAt) return "Never";
    const date =
        typeof lastSyncedAt === "string"
            ? new Date(lastSyncedAt)
            : lastSyncedAt;
    if (Number.isNaN(date.getTime())) return "Never";
    return `${formatDistanceToNow(date)} ago`;
}

export function GoogleCalendarSettings() {
    const [open, setOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const { data: status, isLoading } = useGoogleCalendarStatus();
    const { mutateAsync: disconnect, isPending: isDisconnecting } =
        useDisconnectGoogleCalendar();

    const pill = getStatusPill(status?.status ?? null);

    async function handleDisconnect() {
        const toast = new ToastNotification("disconnect-google-calendar");
        try {
            await disconnect();
            toast.success("Google Calendar disconnected");
            setConfirmOpen(false);
            setOpen(false);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Failed to disconnect Google Calendar";
            toast.error(message);
        }
    }

    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                            pill.className
                        )}
                        aria-label="Google Calendar settings"
                    >
                        <span
                            className={cn(
                                "size-1.5 rounded-full",
                                status?.status === "error"
                                    ? "bg-red-500"
                                    : status?.status === "paused"
                                      ? "bg-amber-500"
                                      : status?.status === "active"
                                        ? "bg-emerald-500"
                                        : "bg-muted-foreground"
                            )}
                        />
                        Google Calendar · {pill.label}
                    </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-4">
                    <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-foreground truncate text-sm font-medium">
                                    {status?.email ?? "Connected"}
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Last synced{" "}
                                    <span className="font-medium">
                                        {isLoading
                                            ? "…"
                                            : formatLastSynced(
                                                  status?.lastSyncedAt ?? null
                                              )}
                                    </span>
                                </p>
                            </div>
                            <span
                                className={cn(
                                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                    pill.className
                                )}
                            >
                                {pill.label}
                            </span>
                        </div>

                        {status?.lastError ? (
                            <p className="rounded-md border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-700 dark:text-red-300">
                                <span className="font-medium">Last error:</span>{" "}
                                {status.lastError}
                            </p>
                        ) : null}

                        <div className="border-border border-t pt-3">
                            <Button
                                variant="destructive"
                                size="sm"
                                className="w-full"
                                onClick={() => setConfirmOpen(true)}
                                disabled={isDisconnecting}
                            >
                                Disconnect Google Calendar
                            </Button>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Disconnect Google Calendar?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Existing events stay on your Google Calendar — we
                            won&apos;t delete them. Your time entries here stay
                            as they are.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDisconnecting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                handleDisconnect();
                            }}
                            disabled={isDisconnecting}
                            className="bg-destructive hover:bg-destructive/90 text-white"
                        >
                            {isDisconnecting ? "Disconnecting…" : "Disconnect"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
