import { useUserProjectTasks } from "@/hooks/users/useUserProjectTasks";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import type {
    TimeEntryCategoryValue,
    TimeEntryTypeValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";

type TaskType = {
    id: string;
    title: string;
};

export function SelectTask({
    defaultData,
    userId,
}: {
    defaultData?: TaskType;
    userId: string;
}) {
    const {
        watch,
        formState: { errors },
        setValue,
    } = useFormContext();

    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<TaskType | null>(
        defaultData ?? null
    );

    const projectId = (watch("projectId") ?? "") as string;
    const type = watch("type") as TimeEntryTypeValue;
    const category = watch("category") as TimeEntryCategoryValue;

    // Clear stale task selection when the user switches to a different project
    // so the previously-picked task can't leak into the new project's dropdown.
    const prevProjectId = useRef(projectId);
    useEffect(() => {
        if (prevProjectId.current && prevProjectId.current !== projectId) {
            setSelected(null);
            setValue("taskId", "");
            setQuery("");
        }
        prevProjectId.current = projectId;
    }, [projectId, setValue]);

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const { data: tasks, isLoading } = useUserProjectTasks({
        userId,
        projectId: projectId,
        search: {
            by: "title",
            value: debouncedQuery,
        },
    });

    // Show task selector for both PROJECTS and RETAINERS categories when type is TASK
    const isProjectOrRetainer =
        category === TIME_ENTRY_CATEGORIES.PROJECTS ||
        category === TIME_ENTRY_CATEGORIES.RETAINERS;

    if (
        (type !== TIME_ENTRY_TYPES.BILLED_TASK &&
            type !== TIME_ENTRY_TYPES.UNBILLED_TASK) ||
        !isProjectOrRetainer ||
        !projectId
    ) {
        return null;
    }

    const handleChange = (selectedId: string) => {
        const selectedTask = tasks?.tasks?.find((t) => t.id === selectedId);

        setSelected(selectedTask || null);
        setValue("taskId", selectedId);
    };

    const baseOptions = (tasks?.tasks || []).map((task) => ({
        label: task.title,
        value: task.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.title, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="projectId">Select Task</Label>
            <div className="flex items-center gap-2">
                <div className="flex-1">
                    <Combobox
                        options={options}
                        value={selected?.id || ""}
                        onChange={handleChange}
                        onSearchChange={setQuery}
                        searchValue={query}
                        loading={isLoading}
                        placeholder="Type at least 2 characters"
                    />
                </div>
                {selected?.id && projectId && (
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 shrink-0"
                        asChild
                    >
                        <Link
                            href={`/dashboard/projects/${projectId}/tasks/${selected.id}`}
                            target="_blank"
                            title="Open task in Project Manager"
                        >
                            <ExternalLink className="h-4 w-4" />
                        </Link>
                    </Button>
                )}
            </div>

            {errors.taskId && (
                <p className="text-sm text-red-500">
                    {errors.taskId.message as string}
                </p>
            )}
        </div>
    );
}
