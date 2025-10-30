import { useSortHeader } from "@/hooks/general/useSortHeader";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ArrowDown, ArrowUp } from "lucide-react";

export function SortableHeader({
    label,
    columnKey,
}: {
    label: string;
    columnKey: string;
}) {
    const { toggleSort, isActive, currentOrder } = useSortHeader(columnKey);

    const Icon = !isActive ? (
        <ArrowUp className="ml-1 h-3.5 w-3.5 opacity-30" />
    ) : currentOrder === "asc" ? (
        <ArrowUp className="text-primary ml-1 h-3.5 w-3.5" />
    ) : (
        <ArrowDown className="text-primary ml-1 h-3.5 w-3.5" />
    );

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={toggleSort}
            className="flex items-center gap-1 font-semibold"
        >
            {label}
            {Icon}
        </Button>
    );
}
