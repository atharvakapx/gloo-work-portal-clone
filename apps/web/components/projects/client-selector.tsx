"use client";

import { useClients } from "@/hooks/clients/useClients";
import type { Client } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@gloo-work-portal/ui/components/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { useState } from "react";

type ClientSelectorProps = {
    value: string | null;
    onChange: (value: string | null) => void;
    placeholder?: string;
};

export function ClientSelector({
    value,
    onChange,
    placeholder = "Select client",
}: ClientSelectorProps) {
    const [open, setOpen] = useState(false);
    const [searchValue, setSearchValue] = useState("");

    const { data: clientsData } = useClients({
        limit: "50",
        search: searchValue
            ? { by: "organizationName", value: searchValue }
            : undefined,
    });

    const clients = clientsData?.clients || [];
    const selectedClient = clients.find((client) => client.id === value);

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(null);
    };

    return (
        <div className="flex shrink-0 items-center gap-2">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full max-w-[280px] justify-between"
                    >
                        <span className="truncate">
                            {selectedClient?.organizationName || placeholder}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[280px] p-0" align="start">
                    <Command shouldFilter={false}>
                        <CommandInput
                            placeholder="Search clients..."
                            value={searchValue}
                            onValueChange={setSearchValue}
                        />
                        <CommandList>
                            <CommandEmpty>No client found.</CommandEmpty>
                            <CommandGroup>
                                {clients.map((client: Client) => (
                                    <CommandItem
                                        key={client.id}
                                        value={client.id}
                                        onSelect={() => {
                                            onChange(
                                                client.id === value
                                                    ? null
                                                    : client.id
                                            );
                                            setOpen(false);
                                        }}
                                    >
                                        <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                value === client.id
                                                    ? "opacity-100"
                                                    : "opacity-0"
                                            )}
                                        />
                                        {client.organizationName}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {value && (
                <Button
                    className="-translate-x-11"
                    variant="ghost"
                    size="icon"
                    onClick={handleClear}
                >
                    <X className="size-4" />
                </Button>
            )}
        </div>
    );
}
