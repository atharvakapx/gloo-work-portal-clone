import { useSearchTaskTemplates } from "@/hooks/task-templates/useSearchTaskTemplates";
import type { SearchTaskTemplateResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useMemo, useState } from "react";

type SelectTemplateProps = {
    onSelect: (templateId: string) => void;
};

export function SelectTemplate({ onSelect }: SelectTemplateProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchTaskTemplateResult | null>(
        null
    );

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchTaskTemplates({
        q: debouncedQuery,
    });

    const handleChange = (selectedId: string) => {
        const selectedTemplate = searchResults?.find(
            (t) => t.id === selectedId
        );
        setSelected(selectedTemplate || null);

        if (selectedId) {
            onSelect(selectedId);
        }
    };

    const options = useMemo(() => {
        const results = (searchResults || []).map((template) => ({
            label: `${template.name} (${template.categoryName})`,
            value: template.id,
        }));

        // Ensure selected template is always in options
        if (
            selected &&
            !results.some((option) => option.value === selected.id)
        ) {
            results.unshift({
                label: `${selected.name} (${selected.categoryName})`,
                value: selected.id,
            });
        }

        return results;
    }, [searchResults, selected]);

    return (
        <div className="flex w-full flex-col gap-3">
            <Label className="text-card-foreground font-semibold">
                Use Template
            </Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search and select a template..."
            />
        </div>
    );
}
