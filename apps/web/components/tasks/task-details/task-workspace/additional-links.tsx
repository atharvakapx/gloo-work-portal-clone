import { GlassCard } from "@/components/ui/glass/glass-card";
import type { Task } from "@gloo-work-portal/api-types";
import { ExternalLink } from "lucide-react";

export function AdditionalLinks({ task }: { task: Task }) {
    const hasLinks = task.additionalLinks && task.additionalLinks.length > 0;

    return (
        <div className="space-y-4">
            <div>
                <h2 className="text-foreground text-lg font-semibold">
                    Additional Links
                </h2>
            </div>

            {hasLinks ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {task.additionalLinks!.map((link, index) => (
                        <GlassCard key={index} className="p-4">
                            <a
                                href={
                                    link.link.startsWith("http")
                                        ? link.link
                                        : `https://${link.link}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary flex items-start gap-2 hover:underline"
                            >
                                <ExternalLink size={16} className="shrink-0" />
                                <span className="wrap-break-words">
                                    {link.description}
                                </span>
                            </a>
                        </GlassCard>
                    ))}
                </div>
            ) : (
                <div className="border-border bg-muted/20 flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <h3 className="text-foreground mb-2 text-lg font-semibold">
                        No links added yet
                    </h3>
                    <p className="text-muted-foreground text-sm">
                        No additional links have been added to this task
                    </p>
                </div>
            )}
        </div>
    );
}
