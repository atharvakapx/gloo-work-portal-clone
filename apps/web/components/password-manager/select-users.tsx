import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { Password, SearchUserResult } from "@gloo-work-portal/api-types";
import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectUsers({ defaultData }: { defaultData?: Password }) {
    const {
        setValue,
        formState: { errors },
    } = useFormContext();

    const [query, setQuery] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // Cache of every user we've seen (defaultData + search results) so we can
    // render labels for selections that aren't in the current search page.
    const userMapRef = useRef<Map<string, SearchUserResult>>(new Map());

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    useEffect(() => {
        if (defaultData?.sharedWithUsers) {
            for (const u of defaultData.sharedWithUsers) {
                userMapRef.current.set(u.id, u);
            }
            const ids = defaultData.sharedWithUsers.map((u) => u.id);
            setSelectedIds(ids);
            setValue("sharedWithUsers", ids);
        }
    }, [defaultData, setValue]);

    useEffect(() => {
        if (searchResults) {
            for (const u of searchResults) {
                userMapRef.current.set(u.id, u);
            }
        }
    }, [searchResults]);

    const handleChange = (ids: string[]) => {
        setSelectedIds(ids);
        setValue("sharedWithUsers", ids);
    };

    const searchOptionIds = new Set((searchResults ?? []).map((u) => u.id));
    const selectedOptions = selectedIds
        .filter((id) => !searchOptionIds.has(id))
        .map((id) => {
            const u = userMapRef.current.get(id);
            return { label: u?.name ?? id, value: id };
        });
    const searchOptions = (searchResults ?? []).map((u) => ({
        label: u.name,
        value: u.id,
    }));
    const options = [...selectedOptions, ...searchOptions];

    return (
        <div className="col-span-2 flex w-full flex-col gap-2">
            <Label htmlFor="sharedWithUsers">Select Users</Label>
            <MultiSelect
                options={options}
                onValueChange={handleChange}
                defaultValue={selectedIds}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search and select users..."
            />

            {errors.sharedWithUsers && (
                <p className="text-sm text-red-500">
                    {errors.sharedWithUsers.message as string}
                </p>
            )}
        </div>
    );
}
