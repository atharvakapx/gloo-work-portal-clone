"use client";

import { CheckIcon } from "lucide-react"; // Import Spinner
import * as React from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";
import {
    Command,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Spinner } from "./spinner";

type Props<T> = {
    options?: T[]; // Optional options
    selectedOption?: T; // Optional selected options
    onChange?: (selected: T) => void;
    onSearchChange?: (query: string) => void; // Optional search change handler
    searchQuery?: string; // Optional search query
    placeholder?: string; // Optional placeholder
    getLabel: (option: T) => string; // Required getLabel function
    getSelectedValue: (option: T) => string; // Required getSelectedValue function
    isLoading?: boolean; // Optional isLoading prop for loading state
};

export function Dropdown<T>(props: Props<T>) {
    const {
        options,
        selectedOption,
        onChange,
        onSearchChange,
        searchQuery = "",
        placeholder = "Select options",
        getLabel,
        getSelectedValue,
        isLoading = false,
    } = props;

    const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);

    const handleSelect = (option: T) => {
        onChange?.(option);
        setIsPopoverOpen(false);
    };

    return (
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
                <Button
                    onClick={() => setIsPopoverOpen(!isPopoverOpen)}
                    className="flex h-auto min-h-10 w-full items-center justify-between rounded-md border bg-inherit p-1 hover:bg-inherit"
                >
                    {selectedOption ? (
                        <span className="text-foreground mx-3 line-clamp-1 text-sm">
                            {getLabel(selectedOption)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground mx-3 line-clamp-1 text-sm">
                            {placeholder}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>

            <PopoverContent
                className="p-0"
                align="start"
                sideOffset={4}
                style={{ width: "var(--radix-popover-trigger-width)" }}
            >
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder="Search..."
                        value={searchQuery}
                        onValueChange={(e) => {
                            onSearchChange?.(e);
                        }}
                    />
                    <CommandList>
                        <CommandGroup>
                            {isLoading ? (
                                <div className="flex items-center justify-center py-2">
                                    <Spinner size="sm" />
                                </div>
                            ) : (
                                options?.map((option) => {
                                    const isSelected =
                                        selectedOption &&
                                        getSelectedValue(selectedOption) ===
                                            getSelectedValue(option);

                                    return (
                                        <CommandItem
                                            key={getSelectedValue(option)}
                                            onSelect={() =>
                                                handleSelect(option)
                                            }
                                            className="cursor-pointer"
                                        >
                                            <div
                                                className={cn(
                                                    "border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                                                    isSelected
                                                        ? "bg-primary text-primary-foreground"
                                                        : "opacity-50"
                                                )}
                                            >
                                                <CheckIcon className="h-4 w-4" />
                                            </div>
                                            <span>{getLabel(option)}</span>
                                        </CommandItem>
                                    );
                                })
                            )}
                        </CommandGroup>
                        <CommandSeparator />
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
