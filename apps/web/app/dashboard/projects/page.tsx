"use client";

import { RenderProject } from "@/components/projects/render-project";
import { useUserProjects } from "@/hooks/projects/useUserProjects";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

export default function ProjectsPage() {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    const hasAccess = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    const { data, isLoading, isError } = useUserProjects({
        userId: session?.user.id as string,
        search: {
            by: "title",
            value: debouncedInput,
        },
    });

    if (isError) {
        return <PageError />;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Projects</h1>

                <div className="flex w-full max-w-80 items-center gap-2">
                    <Search size={20} className="translate-x-10" />
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="w-full pl-10"
                        placeholder="Search by title"
                    />
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex-1 overflow-auto p-8 pt-4">
                    <div className="flex w-full flex-col gap-6">
                        {data?.projects.map((p) => (
                            <RenderProject
                                canEdit={hasAccess}
                                key={p.id}
                                project={p}
                            />
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
