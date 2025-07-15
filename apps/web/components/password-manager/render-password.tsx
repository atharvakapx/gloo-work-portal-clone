import { Capitalize } from "@gloo-work-portal/utils/string";
import type { CreatePasswordSchema } from "@gloo-work-portal/validators/password";
import { ExternalLink, LockKeyhole } from "lucide-react";

export function RenderPassword({ data }: { data: CreatePasswordSchema }) {
    return (
        <div className="border-border bg-card hover:border-primary/30 group relative flex cursor-pointer flex-col rounded-xl border shadow-sm transition-all duration-200 hover:shadow-md">
            {/* Card Header */}
            <div className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-lg">
                        <LockKeyhole className="text-primary" size={20} />
                    </div>
                    <h3 className="text-card-foreground text-base font-semibold">
                        {data.name}
                    </h3>
                </div>

                {/* Category Badge */}
                <span className="bg-secondary/20 text-foreground rounded-full px-3 py-1 text-xs font-medium">
                    {Capitalize(data.category)}
                </span>
            </div>

            {/* Card Body */}
            <div className="px-5 pb-5">
                {/* URL */}
                <div className="text-muted-foreground group-hover:text-primary flex items-center gap-2 truncate text-sm transition-colors duration-150">
                    <ExternalLink size={14} className="shrink-0" />
                    <span className="truncate">{data.url}</span>
                </div>

                {/* Username small hint */}
                <div className="text-muted-foreground mt-2 text-xs">
                    {data.username}
                </div>
            </div>
        </div>
    );
}
