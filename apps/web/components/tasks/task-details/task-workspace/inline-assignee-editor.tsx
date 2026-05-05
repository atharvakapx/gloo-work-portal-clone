"use client";

import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import type { Task } from "@gloo-work-portal/api-types";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Check, Loader2, Pencil, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type InlineAssigneeEditorProps = {
    subtask: Task;
    disabled: boolean;
};

export function InlineAssigneeEditor({
    subtask,
    disabled,
}: InlineAssigneeEditorProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const { mutate: updateTask, isPending } = useUpdateTask();

    const userMapRef = useRef<Map<string, string>>(new Map());

    const debouncedQuery = useDebounce(query, 300);
    const { data: searchResults, isLoading } = useSearchUsers(
        { q: debouncedQuery, includeSelf: true },
        open
    );

    useEffect(() => {
        for (const a of subtask.assignees ?? []) {
            userMapRef.current.set(a.id, a.name);
        }
    }, [subtask.assignees]);

    useEffect(() => {
        if (searchResults) {
            for (const user of searchResults) {
                userMapRef.current.set(user.id, user.name);
            }
        }
    }, [searchResults]);

    const handleOpenChange = useCallback(
        (isOpen: boolean) => {
            if (isOpen) {
                setSelectedIds(subtask.assignees?.map((a) => a.id) ?? []);
                setQuery("");
            }

            if (!isOpen) {
                const currentIds = subtask.assignees?.map((a) => a.id) ?? [];
                const newIds = selectedIds;

                const hasChanged =
                    currentIds.length !== newIds.length ||
                    currentIds.some((id) => !newIds.includes(id));

                if (hasChanged && newIds.length > 0) {
                    updateTask(
                        { id: subtask.id, assignees: newIds },
                        {
                            onError: () => {
                                toast.error("Failed to update assignees");
                            },
                        }
                    );
                } else if (hasChanged && newIds.length === 0) {
                    toast.error("At least one assignee is required");
                }
            }

            setOpen(isOpen);
        },
        [subtask.assignees, subtask.id, selectedIds, updateTask]
    );

    const toggleUser = (userId: string) => {
        setSelectedIds((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    const assignees = subtask.assignees ?? [];
    const firstName = assignees[0]?.name ?? null;
    const extraCount = assignees.length - 1;

    const namesList = (
        <>
            {assignees.length === 0 ? (
                <span className="text-muted-foreground text-sm">
                    Unassigned
                </span>
            ) : (
                <>
                    <span
                        className="text-foreground max-w-[160px] truncate text-sm"
                        title={firstName ?? ""}
                    >
                        {firstName}
                    </span>
                    {extraCount > 0 && (
                        <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium">
                            +{extraCount}
                        </span>
                    )}
                </>
            )}
        </>
    );

    // Read-only display for external users — click to view all assignees
    if (disabled) {
        return (
            <div
                className="max-w-full overflow-hidden"
                onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                }}
            >
                <Popover>
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            className="hover:bg-muted/50 flex max-w-full items-center gap-1.5 overflow-hidden rounded-md px-1.5 py-1 transition-colors"
                        >
                            {namesList}
                        </button>
                    </PopoverTrigger>
                    <PopoverContent
                        className="w-[220px] p-2"
                        align="start"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <p className="text-muted-foreground mb-2 text-xs font-medium">
                            Assignees
                        </p>
                        <div className="space-y-1">
                            {assignees.map((a) => (
                                <div
                                    key={a.id}
                                    className="text-foreground truncate rounded-md px-2 py-1 text-sm"
                                    title={a.name}
                                >
                                    {a.name}
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>
            </div>
        );
    }

    return (
        <div
            className="max-w-full overflow-hidden"
            onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
            }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            "hover:bg-muted/50 group/assignee flex max-w-full items-center gap-1 overflow-hidden rounded-md px-1.5 py-1 transition-colors",
                            open && "bg-muted/50"
                        )}
                    >
                        {namesList}
                        {isPending ? (
                            <Loader2
                                size={12}
                                className="text-muted-foreground shrink-0 animate-spin"
                            />
                        ) : (
                            <Pencil
                                size={12}
                                className="text-muted-foreground shrink-0 opacity-0 transition-opacity group-hover/assignee:opacity-100"
                            />
                        )}
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    className="w-[240px] p-0"
                    align="start"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className="border-border flex items-center gap-2 border-b px-3 py-2">
                        <Search
                            size={14}
                            className="text-muted-foreground shrink-0"
                        />
                        <input
                            type="text"
                            placeholder="Search users..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="placeholder:text-muted-foreground w-full bg-transparent text-sm outline-none"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-[200px] overflow-y-auto p-1">
                        {isLoading && (
                            <div className="flex items-center justify-center py-4">
                                <Loader2
                                    size={16}
                                    className="text-muted-foreground animate-spin"
                                />
                            </div>
                        )}
                        {!isLoading &&
                            searchResults &&
                            searchResults.length === 0 && (
                                <p className="text-muted-foreground py-4 text-center text-sm">
                                    No users found
                                </p>
                            )}
                        {!isLoading &&
                            searchResults?.map((user) => {
                                const isSelected = selectedIds.includes(
                                    user.id
                                );
                                return (
                                    <button
                                        key={user.id}
                                        type="button"
                                        onClick={() => toggleUser(user.id)}
                                        className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors"
                                    >
                                        <div
                                            className={cn(
                                                "border-primary flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                                                isSelected
                                                    ? "bg-primary text-primary-foreground"
                                                    : "opacity-50"
                                            )}
                                        >
                                            {isSelected && <Check size={12} />}
                                        </div>
                                        <span className="truncate">
                                            {user.name}
                                        </span>
                                    </button>
                                );
                            })}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
