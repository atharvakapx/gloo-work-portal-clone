import { usePasswordCategories } from "@/hooks/password-categories/usePaswordCategories";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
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

    const debouncedQuery = useDebounce(query, 500);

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

    // Create options and ensure selected category is always included
    const allCategories = categories?.passwordCategories || [];
    const options = allCategories.map((c) => ({
        label: c.name,
        value: c.name,
    }));

    // If selected category is not in filtered results, add it
    if (selected && !options.find((opt) => opt.value === selected)) {
        options.unshift({
            label: selected,
            value: selected,
        });
    }

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="category"
                className="text-card-foreground font-semibold"
            >
                Select Category
            </Label>
            <Combobox
                options={options}
                value={selected || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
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
