import { useSearchClients } from "@/hooks/clients/useSearchClients";
import type { SearchClientResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useMemo, useState } from "react";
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
        watch,
    } = useFormContext();

    const clientIdValue = watch("clientId");

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchClients({
        q: debouncedQuery,
    });

    const defaultDataId = defaultData?.id;

    useEffect(() => {
        if (defaultData && defaultDataId) {
            setSelected(defaultData);
            setValue("clientId", defaultDataId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultDataId, setValue]);

    // When clientId is reset externally (e.g., form reset), clear local state.
    // When clientId matches defaultData, restore selected from defaultData.
    useEffect(() => {
        if (!clientIdValue) {
            setSelected(null);
            setQuery("");
        } else if (
            defaultData &&
            clientIdValue === defaultDataId &&
            !selected
        ) {
            setSelected(defaultData);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clientIdValue, defaultDataId]);

    const handleChange = (selectedId: string) => {
        const selectedClient = searchResults?.find(
            (client) => client.id === selectedId
        );
        setSelected(selectedClient || null);
        setValue("clientId", selectedId);
    };

    const options = useMemo(() => {
        const results = (searchResults || []).map((client) => ({
            label: client.name ?? "Unknown",
            value: client.id,
        }));

        // Ensure the selected client is always in the options so the Combobox can display its label
        if (
            selected &&
            !results.some((option) => option.value === selected.id)
        ) {
            results.unshift({
                label: selected.name ?? "Unknown",
                value: selected.id,
            });
        }

        return results;
    }, [searchResults, selected]);

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="clientId"
                className="text-card-foreground font-semibold"
            >
                Select Client
            </Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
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
