"use client";

import { CheckIcon, ChevronDown, XCircle } from "lucide-react"; // Import Spinner
import * as React from "react";
import { cn } from "../lib/utils";
import { Badge } from "./badge";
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

type MultiSelectProps<T> = {
    options?: T[]; // Optional options
    selectedOptions?: string[]; // Optional selected options
    onChange?: (selected: string[]) => void; // Optional change handler
    onSearchChange?: (query: string) => void; // Optional search change handler
    searchQuery?: string; // Optional search query
    placeholder?: string; // Optional placeholder
    getLabel: (option: T) => string; // Required getLabel function
    getSelectedValue: (option: T) => string; // Required getSelectedValue function
    maxCount?: number; // Optional maxCount, defaults to 10
    isLoading?: boolean; // Optional isLoading prop for loading state
};

export function MultiSelectDropdown<T>(props: MultiSelectProps<T>) {
    const {
        options,
        selectedOptions = [],
        onChange,
        onSearchChange,
        searchQuery = "",
        placeholder = "Select options",
        getLabel,
        getSelectedValue,
        maxCount = 10,
        isLoading = false,
    } = props;

    const [isPopoverOpen, setIsPopoverOpen] = React.useState(true);

    console.log({ options });

    const toggleOption = (optionValue: string) => {
        const newSelectedValues = selectedOptions.includes(optionValue)
            ? selectedOptions.filter((value) => value !== optionValue)
            : [...selectedOptions, optionValue];
        onChange?.(newSelectedValues);
    };

    const handleClear = () => {
        onChange?.([]);
    };

    const handleTogglePopover = () => {
        setIsPopoverOpen(!isPopoverOpen);
    };

    return (
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
                <Button
                    onClick={handleTogglePopover}
                    className="flex h-auto min-h-10 w-full items-center justify-between rounded-md border bg-inherit p-1 hover:bg-inherit"
                >
                    {selectedOptions.length > 0 ? (
                        <div className="flex w-full items-center justify-between">
                            <div className="flex flex-wrap items-center">
                                {selectedOptions
                                    .slice(0, maxCount)
                                    .map((value) => {
                                        const option = options?.find(
                                            (opt) =>
                                                getSelectedValue(opt) === value
                                        );
                                        return (
                                            option && (
                                                <Badge
                                                    key={value}
                                                    className="m-1 bg-blue-100 text-blue-700"
                                                >
                                                    {getLabel(option)}
                                                    <XCircle
                                                        className="ml-2 h-4 w-4 cursor-pointer"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleOption(value);
                                                        }}
                                                    />
                                                </Badge>
                                            )
                                        );
                                    })}
                                {selectedOptions.length > maxCount && (
                                    <Badge className="text-foreground border-foreground/1 m-1 bg-transparent hover:bg-transparent">
                                        {`+ ${selectedOptions.length - maxCount} more`}
                                        <XCircle
                                            className="ml-2 h-4 w-4 cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onChange?.(
                                                    selectedOptions.slice(
                                                        0,
                                                        maxCount
                                                    )
                                                );
                                            }}
                                        />
                                    </Badge>
                                )}
                            </div>
                            <div className="flex items-center justify-between">
                                <XCircle
                                    className="text-muted-foreground mx-2 h-4 cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleClear();
                                    }}
                                />
                                <ChevronDown className="text-muted-foreground mx-2 h-4 cursor-pointer" />
                            </div>
                        </div>
                    ) : (
                        <span className="text-muted-foreground mx-3 text-sm">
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
                                    const isSelected = selectedOptions.includes(
                                        getSelectedValue(option)
                                    );
                                    return (
                                        <CommandItem
                                            key={getSelectedValue(option)}
                                            onSelect={() =>
                                                toggleOption(
                                                    getSelectedValue(option)
                                                )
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

                        <CommandGroup>
                            {selectedOptions.length > 0 && (
                                <CommandItem
                                    onSelect={handleClear}
                                    className="flex-1 cursor-pointer justify-center"
                                >
                                    Clear All
                                </CommandItem>
                            )}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
