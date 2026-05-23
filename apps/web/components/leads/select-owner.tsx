import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { Lead } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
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

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    useEffect(() => {
        if (defaultData?.owner) {
            setSelected(defaultData.owner);
            setValue("ownerId", defaultData.owner.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedOwner = searchResults?.find(
            (user) => user.id === selectedId
        );
        setSelected(
            selectedOwner
                ? { id: selectedOwner.id, name: selectedOwner.name }
                : null
        );
        setValue("ownerId", selectedId);
    };

    const baseOptions = (searchResults || []).map((user) => ({
        label: user.name,
        value: user.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.name, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="ownerId">Select Owner *</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Select owner"
            />

            {errors.ownerId && (
                <p className="text-sm text-red-500">
                    {errors.ownerId.message as string}
                </p>
            )}
        </div>
    );
}
