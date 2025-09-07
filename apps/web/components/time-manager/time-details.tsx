import { formatDateWithTZ } from "@gloo-work-portal/utils/date";
import { Pencil } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";

export function TimeDetails() {
    const { getValues } = useFormContext();

    const timeDiffInHours = getValues("durationInHours");
    const timezone = getValues("timezone");
    const date = getValues("date");
    const startTime = getValues("startTime"); // HH:MM:SS
    const endTime = getValues("endTime"); // HH:MM:SS
    const allDay = getValues("allDay");

    const formattedDate = formatDateWithTZ(date, timezone);
    const formattedStart = startTime;
    const formattedEnd = endTime;

    return (
        <GlassFormSection
            title="Time Details"
            description="Add any extra information here"
            icon={<Pencil className="size-5" />}
        >
            <div className="text-muted-foreground grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                <div className="flex flex-col gap-2">
                    <span className="text-foreground font-medium">Date</span>
                    <span>{formattedDate}</span>
                </div>

                <div className="flex flex-col gap-2">
                    <span className="text-foreground font-medium">
                        Start Time
                    </span>
                    <span>{formattedStart}</span>
                </div>

                <div className="flex flex-col gap-2">
                    <span className="text-foreground font-medium">
                        End Time
                    </span>
                    <span>{formattedEnd}</span>
                </div>

                {timeDiffInHours && (
                    <div className="flex flex-col gap-2">
                        <span className="text-foreground font-medium">
                            Duration
                        </span>
                        <span>{timeDiffInHours} hour</span>
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <span className="text-foreground font-medium">All Day</span>
                    <span>{allDay ? "Yes" : "No"}</span>
                </div>
            </div>
        </GlassFormSection>
    );
}
