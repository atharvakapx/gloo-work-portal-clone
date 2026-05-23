import { useClients } from "@/hooks/clients/useClients";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type ClientType = {
    id: string;
    name: string | null;
};

export function SelectClient({ defaultData }: { defaultData?: ClientType }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<ClientType | null>(
        defaultData ?? null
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
                by: "organizationName",
                value: query,
            },
        },
        shouldFetch
    );

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("clientId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedClient = searchResults?.clients.find(
            (client) => client.id === selectedId
        );

        setSelected(
            selectedClient
                ? {
                      id: selectedClient?.id,
                      name: selectedClient?.organizationName ?? "Unknown",
                  }
                : null
        );

        setValue("clientId", selectedId);
    };

    const baseOptions = (searchResults?.clients || []).map((client) => ({
        label: client.organizationName ?? "Unknown",
        value: client.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [
                  { label: selected.name ?? "Unknown", value: selected.id },
                  ...baseOptions,
              ]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="clientId">Client</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Type at least 2 characters"
            />

            {errors.clientId && (
                <p className="text-sm text-red-500">
                    {errors.clientId.message as string}
                </p>
            )}
        </div>
    );
}
