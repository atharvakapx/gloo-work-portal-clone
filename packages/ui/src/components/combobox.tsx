"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/utils";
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

type Props = {
    options: { value: string; label: string }[];
    placeholder?: string;
    value?: string;
    onChange?: (value: string) => void;
    onSearchChange?: (search: string) => void;
    searchValue?: string;
    loading?: boolean;
    disabled?: boolean;
};

export function Combobox({
    options,
    placeholder = "Select Option...",
    onChange,
    value,
    onSearchChange,
    searchValue = "",
    loading = false,
    disabled = false,
}: Props) {
    const [open, setOpen] = React.useState(false);

    const selectedLabel = value
        ? options.find((option) => option.value === value)?.label
        : placeholder;

    // Sort options to show selected one at the top
    const sortedOptions = React.useMemo(() => {
        if (!options || !value) return options || [];

        const selectedOption = options.find((opt) => opt.value === value);
        const otherOptions = options.filter((opt) => opt.value !== value);

        return selectedOption ? [selectedOption, ...otherOptions] : options;
    }, [options, value]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className="w-full justify-between"
                >
                    {selectedLabel}
                    <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>

            <PopoverContent
                className="w-auto p-0"
                align="start"
                style={{ width: "var(--radix-popover-trigger-width)" }}
            >
                <Command className="w-full" shouldFilter={false}>
                    <CommandInput
                        placeholder={placeholder}
                        value={searchValue}
                        onValueChange={onSearchChange}
                    />
                    <CommandList>
                        {loading ? (
                            <div className="flex items-center justify-center p-4">
                                <Spinner size="sm" />
                            </div>
                        ) : (
                            <>
                                <CommandEmpty>No option found.</CommandEmpty>
                                <CommandGroup>
                                    {sortedOptions.map((option) => (
                                        <CommandItem
                                            key={option.value}
                                            value={option.value}
                                            onSelect={(currentValue) => {
                                                const selected =
                                                    currentValue === value
                                                        ? ""
                                                        : currentValue;
                                                onChange?.(selected);
                                                setOpen(false);
                                            }}
                                        >
                                            <CheckIcon
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    value === option.value
                                                        ? "opacity-100"
                                                        : "opacity-0"
                                                )}
                                            />
                                            {option.label}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
