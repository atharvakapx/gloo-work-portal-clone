"use client";

import type { Project, ProjectAccess } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { formatDateWithTZ } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { CreateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { CheckCircle2, Pencil, Users } from "lucide-react";
import { GlassFormSection } from "../ui/glass";

type TimeEntryPreviewProps = {
    formData: CreateTimeEntrySchema & { userIds: string[] };
    project: Project;
    team: ProjectAccess[];
    onConfirm: () => void;
    onCancel: () => void;
    isCreating: boolean;
};

export function TimeEntryPreview({
    formData,
    project,
    team,
    onConfirm,
    onCancel,
    isCreating,
}: TimeEntryPreviewProps) {
    const selectedUsers = team.filter((member) =>
        formData.userIds.includes(member.user.id)
    );

    const categoryLabel = formData.category
        ? Capitalize(formData.category.replace("_", " "))
        : "";
    const typeLabel = formData.type ? Capitalize(formData.type) : "";
    const statusLabel = formData.status ? Capitalize(formData.status) : "";

    // Format time for display (convert HH:MM:SS to readable format)
    const formatTimeDisplay = (time: string | undefined): string => {
        if (!time) return "N/A";
        const [hour, minute] = time.split(":").map(Number);
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? "AM" : "PM";
        return `${displayHour}:${minute.toString().padStart(2, "0")} ${ampm}`;
    };

    return (
        <div className="space-y-6">
            <div className="bg-muted/50 border-border rounded-lg border p-4">
                <div className="mb-4 flex items-center gap-2">
                    <CheckCircle2 className="text-primary size-5" />
                    <h3 className="text-foreground text-lg font-semibold">
                        Review Time Entries
                    </h3>
                </div>
                <p className="text-muted-foreground text-sm">
                    You are about to create {selectedUsers.length} time
                    {selectedUsers.length === 1 ? " entry" : " entries"} for the
                    following team members:
                </p>
            </div>

            <div className="space-y-6">
                {/* Selected Users */}
                <GlassFormSection
                    title="Selected Team Members"
                    description={`${selectedUsers.length} team member${selectedUsers.length === 1 ? "" : "s"} selected`}
                    icon={<Users className="size-5" />}
                >
                    <div className="space-y-2">
                        {selectedUsers.map((member) => (
                            <div
                                key={member.user.id}
                                className="text-foreground text-sm"
                            >
                                • {member.user.name}
                            </div>
                        ))}
                    </div>
                </GlassFormSection>

                {/* Time Details - Match TimeDetails component style */}
                <GlassFormSection
                    title="Time Details"
                    description="Add any extra information here"
                    icon={<Pencil className="size-5" />}
                >
                    <div className="text-muted-foreground grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Date
                            </span>
                            <span>
                                {formData.date
                                    ? formatDateWithTZ(
                                          formData.date instanceof Date
                                              ? formData.date.toISOString()
                                              : typeof formData.date ===
                                                  "string"
                                                ? formData.date
                                                : String(formData.date),
                                          formData.timezone
                                      )
                                    : "N/A"}
                            </span>
                        </div>

                        {!formData.allDay && (
                            <>
                                <div className="flex flex-col gap-2">
                                    <span className="text-foreground font-medium">
                                        Start Time
                                    </span>
                                    <span>
                                        {formatTimeDisplay(formData.startTime)}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <span className="text-foreground font-medium">
                                        End Time
                                    </span>
                                    <span>
                                        {formatTimeDisplay(formData.endTime)}
                                    </span>
                                </div>
                            </>
                        )}

                        {formData.durationInHours && (
                            <div className="flex flex-col gap-2">
                                <span className="text-foreground font-medium">
                                    Duration
                                </span>
                                <span>
                                    {formData.durationInHours.toFixed(2)} hour
                                </span>
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                All Day
                            </span>
                            <span>{formData.allDay ? "Yes" : "No"}</span>
                        </div>
                    </div>
                </GlassFormSection>

                {/* Entry Details */}
                <GlassFormSection
                    title="Entry Information"
                    description="Details about the time entry"
                    icon={<Pencil className="size-5" />}
                >
                    <div className="text-muted-foreground grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Title
                            </span>
                            <span className="text-foreground">
                                {formData.title || "N/A"}
                            </span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Category
                            </span>
                            <span>{categoryLabel}</span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Type
                            </span>
                            <span>{typeLabel}</span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Status
                            </span>
                            <span>{statusLabel}</span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <span className="text-foreground font-medium">
                                Project
                            </span>
                            <span>{project.title}</span>
                        </div>
                        {formData.isBillable && (
                            <div className="flex flex-col gap-2">
                                <span className="text-foreground font-medium">
                                    Billable
                                </span>
                                <span>
                                    Yes
                                    {formData.hourlyRate
                                        ? ` ($${formData.hourlyRate.toFixed(2)}/hr)`
                                        : ""}
                                </span>
                            </div>
                        )}
                    </div>
                </GlassFormSection>

                {formData.description && (
                    <GlassFormSection
                        title="Description"
                        description="Additional details"
                        icon={<Pencil className="size-5" />}
                    >
                        <p className="text-foreground text-sm">
                            {formData.description}
                        </p>
                    </GlassFormSection>
                )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
                <Button
                    variant="outline"
                    onClick={onCancel}
                    disabled={isCreating}
                >
                    Cancel
                </Button>
                <Button onClick={onConfirm} disabled={isCreating}>
                    {isCreating
                        ? `Creating ${selectedUsers.length} Entries...`
                        : `Confirm & Create ${selectedUsers.length} Entries`}
                </Button>
            </div>
        </div>
    );
}
