import { useServiceCategories } from "@/hooks/service-categories/useServiceCategories";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type CategoryType = {
    id: string;
    name: string;
};

export function SelectCategory({
    defaultData,
}: {
    defaultData?: CategoryType;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<CategoryType | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useServiceCategories({
        search: {
            by: "name",
            value: debouncedQuery,
        },
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("categoryId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedCategory = searchResults?.serviceCategories.find(
            (c) => c.id === selectedId
        );
        setSelected(selectedCategory || null);
        setValue("categoryId", selectedId);
    };

    const baseOptions = (searchResults?.serviceCategories || []).map((c) => ({
        label: c.name,
        value: c.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.name, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="categoryId">Category</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search categories..."
            />

            {errors.categoryId && (
                <p className="text-sm text-red-500">
                    {errors.categoryId.message as string}
                </p>
            )}
        </div>
    );
}
