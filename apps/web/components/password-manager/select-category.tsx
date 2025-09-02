import { usePasswordCategories } from "@/hooks/password-categories/usePaswordCategories";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectCategory({ defaultData }: { defaultData?: string }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<string | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const { data: categories, isLoading } = usePasswordCategories({
        search: {
            by: "name",
            value: debouncedQuery,
        },
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("category", defaultData);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: string) => {
        setSelected(selected);
        setValue("category", selected);
    };

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="category"
                className="text-card-foreground font-semibold"
            >
                Select Category
            </Label>
            <Dropdown
                getLabel={(d) => d}
                getSelectedValue={(d) => d}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={categories?.passwordCategories.map((c) => c.name)}
                isLoading={isLoading}
                placeholder="Select a category"
            />

            {errors.category && (
                <p className="text-sm text-red-500">
                    {errors.category.message as string}
                </p>
            )}
        </div>
    );
}
