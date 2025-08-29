import { useClients } from "@/hooks/clients/useClients";
import type { Project } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type ClientType = {
    id: string;
    name: string;
};

export function SelectClient({ defaultData }: { defaultData?: Project }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<ClientType | null>(
        defaultData?.client ?? null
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
        if (defaultData?.client) {
            setSelected(defaultData.client);
            setValue("clientId", defaultData.client.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: ClientType) => {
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
                options={searchResults?.clients.map((c) => ({
                    name: c.name,
                    id: c.id,
                }))}
                isLoading={isLoading}
                placeholder="Type at least 2 characters to search clients"
            />

            {errors.clientId && (
                <p className="text-sm text-red-500">
                    {errors.clientId.message as string}
                </p>
            )}
        </div>
    );
}
