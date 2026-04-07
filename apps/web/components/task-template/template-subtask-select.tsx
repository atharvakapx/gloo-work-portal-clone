"use client";

import { useSearchSubtasks } from "@/hooks/tasks/useSearchSubtasks";
import type { MultiSelectOption } from "@gloo-work-portal/ui/components/multi-select";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
    onValueChange: (selectedIds: string[]) => void;
    defaultValue?: string[];
    /** Pre-loaded subtask labels for default values (from template data) */
    defaultLabels?: Map<string, string>;
};

export function TemplateSubtaskSelect({
    onValueChange,
    defaultValue = [],
    defaultLabels,
}: Props) {
    const [query, setQuery] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>(defaultValue);

    // Cache subtask labels (id -> "Subtask Name (Parent: Parent Name)")
    const labelMapRef = useRef<Map<string, string>>(
        new Map(defaultLabels ?? [])
    );

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchSubtasks({
        q: debouncedQuery,
    });

    // Update label map when search results change
    useEffect(() => {
        if (searchResults) {
            for (const subtask of searchResults) {
                labelMapRef.current.set(
                    subtask.id,
                    `${subtask.name} (Parent: ${subtask.parentTaskName})`
                );
            }
        }
    }, [searchResults]);

    const defaultValueKey = defaultValue.join(",");

    useEffect(() => {
        setSelectedIds(defaultValue);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultValueKey]);

    const handleChange = useCallback(
        (ids: string[]) => {
            setSelectedIds(ids);
            onValueChange(ids);
        },
        [onValueChange]
    );

    // Build options from search results
    const searchOptions: MultiSelectOption[] = (searchResults || []).map(
        (subtask) => ({
            label: `${subtask.name} (Parent: ${subtask.parentTaskName})`,
            value: subtask.id,
        })
    );

    // Add entries for selected items not in current search results
    const searchOptionIds = new Set(searchOptions.map((o) => o.value));
    const selectedOptions: MultiSelectOption[] = selectedIds
        .filter((id) => !searchOptionIds.has(id))
        .map((id) => ({
            label: labelMapRef.current.get(id) ?? id,
            value: id,
        }));

    const options = [...selectedOptions, ...searchOptions];

    return (
        <MultiSelect
            options={options}
            onValueChange={handleChange}
            defaultValue={selectedIds}
            onSearchChange={setQuery}
            searchValue={query}
            loading={isLoading}
            placeholder="Search and select subtasks..."
        />
    );
}
