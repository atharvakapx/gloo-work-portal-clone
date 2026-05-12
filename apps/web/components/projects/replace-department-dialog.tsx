import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { SearchUserResult } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

type ReplaceUser = {
    user: SearchUserResult;
    bHours: number;
    nbHours: number;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    departmentName: string;
    sourceBHours: number;
    sourceNbHours: number;
    excludeUserIds: string[];
    onApply: (
        users: { userId: string; bHours: number; nbHours: number }[]
    ) => void;
};

const HOUR_STEP = 0.25;

function splitEvenly(total: number, parts: number): number[] {
    if (parts <= 0) return [];
    const totalSteps = Math.round(total / HOUR_STEP);
    const baseSteps = Math.floor(totalSteps / parts);
    const remainder = totalSteps - baseSteps * parts;
    return Array.from({ length: parts }, (_, i) => {
        const steps = baseSteps + (i < remainder ? 1 : 0);
        return Math.round(steps * HOUR_STEP * 100) / 100;
    });
}

export function ReplaceDepartmentDialog({
    open,
    onOpenChange,
    departmentName,
    sourceBHours,
    sourceNbHours,
    excludeUserIds,
    onApply,
}: Props) {
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebounce(query, 500);
    const [picked, setPicked] = useState<ReplaceUser[]>([]);

    const { data: searchResults = [], isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    useEffect(() => {
        if (!open) {
            setPicked([]);
            setQuery("");
        }
    }, [open]);

    useEffect(() => {
        const bSplits = splitEvenly(sourceBHours, picked.length);
        const nbSplits = splitEvenly(sourceNbHours, picked.length);
        setPicked((prev) =>
            prev.map((p, i) => ({
                ...p,
                bHours: bSplits[i] ?? 0,
                nbHours: nbSplits[i] ?? 0,
            }))
        );
    }, [picked.length, sourceBHours, sourceNbHours]);

    const pickedIds = picked.map((p) => p.user.id);

    const filteredResults = searchResults.filter(
        (u) => !excludeUserIds.includes(u.id) && !pickedIds.includes(u.id)
    );

    const options = filteredResults.map((u) => ({
        label: u.name,
        value: u.id,
    }));

    function handlePick(userId: string) {
        const user = searchResults.find((u) => u.id === userId);
        if (!user) return;
        setPicked((prev) => [...prev, { user, bHours: 0, nbHours: 0 }]);
        setQuery("");
    }

    function handleRemove(userId: string) {
        setPicked((prev) => prev.filter((p) => p.user.id !== userId));
    }

    function handleHourChange(
        userId: string,
        field: "bHours" | "nbHours",
        value: number
    ) {
        setPicked((prev) =>
            prev.map((p) =>
                p.user.id === userId ? { ...p, [field]: value } : p
            )
        );
    }

    const totalB = picked.reduce((sum, p) => sum + (p.bHours || 0), 0);
    const totalNb = picked.reduce((sum, p) => sum + (p.nbHours || 0), 0);
    const bMismatch = Math.abs(totalB - sourceBHours) > 0.01;
    const nbMismatch = Math.abs(totalNb - sourceNbHours) > 0.01;

    function handleApply() {
        onApply(
            picked.map((p) => ({
                userId: p.user.id,
                bHours: p.bHours || 0,
                nbHours: p.nbHours || 0,
            }))
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        Replace {departmentName} with users
                    </DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-4">
                    <div className="text-muted-foreground text-sm">
                        Source allocation: {sourceBHours}h billable /{" "}
                        {sourceNbHours}h non-billable. Hours are split equally
                        when you add a user; adjust as needed.
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label>Add users</Label>
                        <Combobox
                            options={options}
                            value=""
                            onChange={handlePick}
                            onSearchChange={setQuery}
                            searchValue={query}
                            loading={isLoading}
                            placeholder="Search users..."
                        />
                    </div>

                    {picked.length > 0 && (
                        <div className="flex flex-col gap-2">
                            {picked.map((p) => (
                                <div
                                    key={p.user.id}
                                    className="bg-muted/30 rounded-md border p-3"
                                >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-medium">
                                            {p.user.name}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                                handleRemove(p.user.id)
                                            }
                                            className="h-7 w-7 shrink-0"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="flex flex-col gap-1">
                                            <Label
                                                htmlFor={`replace-b-${p.user.id}`}
                                                className="text-xs"
                                            >
                                                Billable
                                            </Label>
                                            <Input
                                                id={`replace-b-${p.user.id}`}
                                                type="number"
                                                min={0}
                                                step={HOUR_STEP}
                                                value={p.bHours}
                                                onChange={(e) =>
                                                    handleHourChange(
                                                        p.user.id,
                                                        "bHours",
                                                        Number(
                                                            e.target.value
                                                        ) || 0
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <Label
                                                htmlFor={`replace-nb-${p.user.id}`}
                                                className="text-xs"
                                            >
                                                Non-billable
                                            </Label>
                                            <Input
                                                id={`replace-nb-${p.user.id}`}
                                                type="number"
                                                min={0}
                                                step={HOUR_STEP}
                                                value={p.nbHours}
                                                onChange={(e) =>
                                                    handleHourChange(
                                                        p.user.id,
                                                        "nbHours",
                                                        Number(
                                                            e.target.value
                                                        ) || 0
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {picked.length > 0 && (
                        <div className="text-muted-foreground flex flex-col gap-1 border-t pt-3 text-xs">
                            <span>
                                Billable total: {totalB.toFixed(2)} /{" "}
                                {sourceBHours.toFixed(2)}
                                {bMismatch && (
                                    <span className="ml-1 text-amber-600">
                                        (mismatch)
                                    </span>
                                )}
                            </span>
                            <span>
                                Non-billable total: {totalNb.toFixed(2)} /{" "}
                                {sourceNbHours.toFixed(2)}
                                {nbMismatch && (
                                    <span className="ml-1 text-amber-600">
                                        (mismatch)
                                    </span>
                                )}
                            </span>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={picked.length === 0}
                        onClick={handleApply}
                    >
                        Apply replacement
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
