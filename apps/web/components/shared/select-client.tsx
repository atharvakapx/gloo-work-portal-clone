import { useSearchClients } from "@/hooks/clients/useSearchClients";
import type { SearchClientResult } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectClient({
    defaultData,
}: {
    defaultData?: SearchClientResult;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchClientResult | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const { data: searchResults, isLoading } = useSearchClients({
        q: debouncedQuery,
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("clientId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: SearchClientResult) => {
        setSelected(selected);
        setValue("clientId", selected.id);
    };

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="clientId"
                className="text-card-foreground font-semibold"
            >
                Select Client
            </Label>
            <Dropdown
                getLabel={(d) => d.name}
                getSelectedValue={(d) => d.id}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={searchResults?.map((c) => ({
                    name: c.name,
                    id: c.id,
                }))}
                isLoading={isLoading}
                placeholder="Select a client"
            />

            {errors.clientId && (
                <p className="text-sm text-red-500">
                    {errors.clientId.message as string}
                </p>
            )}
        </div>
    );
}
