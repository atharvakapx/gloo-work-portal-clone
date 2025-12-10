import { GlassCard } from "@/components/ui/glass/glass-card";
import type { Task } from "@gloo-work-portal/api-types";
import { ExternalLink } from "lucide-react";

export function AdditionalLinks({ task }: { task: Task }) {
    return (
        <div>
            {task.additionalLinks && task.additionalLinks.length > 0 && (
                <div className="space-y-6">
                    <h2 className="text-lg font-semibold">Additional Links</h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {task.additionalLinks.map((link, index) => (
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
                                    <ExternalLink
                                        size={16}
                                        className="shrink-0"
                                    />
                                    <span className="break-words">
                                        {link.description}
                                    </span>
                                </a>
                            </GlassCard>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
