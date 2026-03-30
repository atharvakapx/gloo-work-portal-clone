"use client";

import { Check, ChevronDown, X } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Badge } from "./badge";
import { Button } from "./button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Spinner } from "./spinner";

export interface MultiSelectOption {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
}

interface MultiSelectProps {
    options: MultiSelectOption[];
    onValueChange: (value: string[]) => void;
    defaultValue?: string[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyIndicator?: React.ReactNode;
    maxCount?: number;
    className?: string;
    disabled?: boolean;
    loading?: boolean;
    onSearchChange?: (search: string) => void;
    searchValue?: string;
}

export function MultiSelect({
    options,
    onValueChange,
    defaultValue = [],
    placeholder = "Select items",
    searchPlaceholder = "Search...",
    emptyIndicator = (
        <div className="text-center text-sm">No options found.</div>
    ),
    maxCount = 3,
    className,
    disabled = false,
    loading = false,
    onSearchChange,
    searchValue = "",
}: MultiSelectProps) {
    const [open, setOpen] = React.useState(false);
    const [selectedValues, setSelectedValues] =
        React.useState<string[]>(defaultValue);

    const handleUnselect = (value: string) => {
        const newSelectedValues = selectedValues.filter((v) => v !== value);
        setSelectedValues(newSelectedValues);
        onValueChange(newSelectedValues);
    };

    const handleSelect = (value: string) => {
        const newSelectedValues = selectedValues.includes(value)
            ? selectedValues.filter((v) => v !== value)
            : [...selectedValues, value];
        setSelectedValues(newSelectedValues);
        onValueChange(newSelectedValues);
    };

    const handleClear = () => {
        setSelectedValues([]);
        onValueChange([]);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const input = e.target as HTMLInputElement;
        if (input.value === "") {
            if (e.key === "Delete" || e.key === "Backspace") {
                if (selectedValues.length > 0) {
                    handleUnselect(selectedValues[selectedValues.length - 1]);
                }
            }
            if (e.key === "Escape") {
                input.blur();
            }
        }
    };

    const selectables = options.filter(
        (option) => !selectedValues.includes(option.value)
    );

    // Sort selectables to show recently selected items at the top
    const sortedSelectables = React.useMemo(() => {
        if (selectedValues.length === 0) return selectables;

        // Sort by whether the option was recently in selectedValues
        return [...selectables].sort((a, b) => {
            // This doesn't apply to selectables since they're filtered out,
            // but we can sort alphabetically for better UX
            return a.label.localeCompare(b.label);
        });
    }, [selectables, selectedValues.length]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "h-auto min-h-10 w-full justify-between",
                        className
                    )}
                    disabled={disabled}
                >
                    <div className="flex flex-wrap gap-1">
                        {selectedValues.length === 0 && (
                            <span className="text-muted-foreground text-sm">
                                {placeholder}
                            </span>
                        )}
                        {selectedValues.slice(0, maxCount).map((value) => {
                            const option = options.find(
                                (o) => o.value === value
                            );
                            const IconComponent = option?.icon;
                            return (
                                <Badge
                                    variant="secondary"
                                    key={value}
                                    className="mb-1 mr-1"
                                >
                                    {IconComponent && (
                                        <IconComponent className="mr-2 h-4 w-4" />
                                    )}
                                    {option?.label}
                                    <span
                                        role="button"
                                        tabIndex={0}
                                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                handleUnselect(value);
                                            }
                                        }}
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                        }}
                                        onClick={() => handleUnselect(value)}
                                    >
                                        <X className="text-muted-foreground hover:text-foreground h-3 w-3" />
                                    </span>
                                </Badge>
                            );
                        })}
                        {selectedValues.length > maxCount && (
                            <Badge variant="secondary" className="mb-1 mr-1">
                                +{selectedValues.length - maxCount} more
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {selectedValues.length > 0 && (
                            <span
                                role="button"
                                tabIndex={0}
                                className="ring-offset-background focus:ring-ring rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleClear();
                                    }
                                }}
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                }}
                                onClick={handleClear}
                            >
                                <X className="text-muted-foreground hover:text-foreground h-4 w-4" />
                            </span>
                        )}
                        <ChevronDown className="text-muted-foreground h-4 w-4 shrink-0" />
                    </div>
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-auto p-0"
                align="start"
                style={{ width: "var(--radix-popover-trigger-width)" }}
            >
                <Command onKeyDown={handleKeyDown} shouldFilter={false}>
                    <CommandInput
                        placeholder={searchPlaceholder}
                        value={searchValue}
                        onValueChange={onSearchChange}
                    />
                    <CommandList>
                        {loading && (
                            <CommandEmpty>
                                <div className="flex items-center justify-center p-4">
                                    <Spinner size="sm" />
                                </div>
                            </CommandEmpty>
                        )}
                        {!loading && sortedSelectables.length === 0 && (
                            <CommandEmpty>{emptyIndicator}</CommandEmpty>
                        )}
                        {!loading && sortedSelectables.length > 0 && (
                            <CommandGroup>
                                {sortedSelectables.map((option) => {
                                    const isSelected = selectedValues.includes(
                                        option.value
                                    );
                                    const IconComponent = option.icon;
                                    return (
                                        <CommandItem
                                            key={option.value}
                                            onSelect={() =>
                                                handleSelect(option.value)
                                            }
                                            className="cursor-pointer"
                                        >
                                            <div
                                                className={cn(
                                                    "border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                                                    isSelected
                                                        ? "bg-primary text-primary-foreground"
                                                        : "opacity-50 [&_svg]:invisible"
                                                )}
                                            >
                                                <Check
                                                    className={cn("h-4 w-4")}
                                                />
                                            </div>
                                            {IconComponent && (
                                                <IconComponent className="text-muted-foreground mr-2 h-4 w-4" />
                                            )}
                                            <span>{option.label}</span>
                                        </CommandItem>
                                    );
                                })}
                            </CommandGroup>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
