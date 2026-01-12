import { useUserProjectTasks } from "@/hooks/users/useUserProjectTasks";
import { useSession } from "@/lib/auth";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import type {
    TimeEntryCategoryValue,
    TimeEntryTypeValue,
} from "@gloo-work-portal/types/db";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

type TaskType = {
    id: string;
    title: string;
};

export function SelectTask({ defaultData }: { defaultData?: TaskType }) {
    const { data: session } = useSession();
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

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const { data: tasks, isLoading } = useUserProjectTasks({
        userId: session?.user.id ?? "",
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

    if (type !== TIME_ENTRY_TYPES.TASK || !isProjectOrRetainer || !projectId) {
        return null;
    }

    const handleChange = (selectedId: string) => {
        const selectedTask = tasks?.tasks?.find((t) => t.id === selectedId);

        setSelected(selectedTask || null);
        setValue("taskId", selectedId);
    };

    const options = (tasks?.tasks || []).map((task) => ({
        label: task.title,
        value: task.id,
    }));

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="projectId">Select Task</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Type at least 2 characters"
            />

            {errors.taskId && (
                <p className="text-sm text-red-500">
                    {errors.taskId.message as string}
                </p>
            )}
        </div>
    );
}
