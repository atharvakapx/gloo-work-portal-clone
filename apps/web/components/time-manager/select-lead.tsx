import { useSearchPitchLeads } from "@/hooks/leads/useSearchPitchLeads";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type LeadType = {
    id: string;
    projectName: string | null;
    companyName: string;
};

export function SelectLead({ defaultData }: { defaultData?: LeadType }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<LeadType | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchPitchLeads({
        q: debouncedQuery,
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("leadId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedLead = searchResults?.find(
            (lead) => lead.id === selectedId
        );
        if (selectedLead) {
            setSelected({
                id: selectedLead.id,
                projectName: selectedLead.projectName,
                companyName: selectedLead.companyName,
            });
        } else {
            setSelected(null);
        }
        setValue("leadId", selectedId);
    };

    const baseOptions = (searchResults || []).map((lead) => ({
        label: `${lead.projectName || "Untitled"} (${lead.companyName})`,
        value: lead.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [
                  {
                      label: `${selected.projectName || "Untitled"} (${selected.companyName})`,
                      value: selected.id,
                  },
                  ...baseOptions,
              ]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="leadId">Pitch Lead</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search for a pitch lead..."
            />

            {errors.leadId && (
                <p className="text-sm text-red-500">
                    {errors.leadId.message as string}
                </p>
            )}
        </div>
    );
}
