import { useClients } from "@/hooks/clients/useClients";
import type { Lead } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type OwnerType = {
    id: string;
    name: string;
};

export function SelectOwner({ defaultData }: { defaultData?: Lead }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<OwnerType | null>(
        defaultData?.owner ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const shouldFetch = debouncedQuery.length >= 2;

    const { data: searchResults, isLoading } = useClients(
        {
            search: {
                by: "name",
                value: query,
            },
        },
        shouldFetch
    );

    useEffect(() => {
        if (defaultData?.owner) {
            setSelected(defaultData.owner);
            setValue("ownerId", defaultData.owner.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: OwnerType) => {
        setSelected(selected);
        setValue("ownerId", selected.id);
    };

    return (
        <div className="col-span-2 flex w-full flex-col gap-2">
            <Label htmlFor="ownerId">Select Owner</Label>
            <Dropdown
                getLabel={(d) => d.name}
                getSelectedValue={(d) => d.id}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={searchResults?.clients.map((c) => ({
                    name: c.name,
                    id: c.id,
                }))}
                isLoading={isLoading}
                placeholder="Type at least 2 characters"
            />

            {errors.ownerId && (
                <p className="text-sm text-red-500">
                    {errors.ownerId.message as string}
                </p>
            )}
        </div>
    );
}
