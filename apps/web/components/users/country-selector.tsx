"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@gloo-work-portal/ui/components/command";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Popover,
    PopoverContent,
} from "@gloo-work-portal/ui/components/popover";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { PopoverTrigger } from "@radix-ui/react-popover";
import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import React from "react";
import { useFormContext } from "react-hook-form";

countries.registerLocale(enLocale);

const countryObject = countries.getNames("en");

const countryList = Object.entries(countryObject).map(([code, name]) => ({
    value: code.toLowerCase(),
    label: name,
}));

export function CountrySelector({ defaultValue }: { defaultValue?: string }) {
    const {
        setValue,
        formState: { errors },
    } = useFormContext();

    const [open, setOpen] = React.useState(false);
    const [country, setCountry] = React.useState(defaultValue ?? "");

    function handleSelect(currentValue: string) {
        setValue("country", currentValue);
        setCountry(currentValue);

        const code = countryList.find((c) => c.label === currentValue)?.value;
        setValue("countryCode", code);

        setOpen(false);
    }

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="country">Country</Label>

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="justify-between"
                    >
                        {country
                            ? countryList.find((c) => c.label === country)
                                  ?.label
                            : "Select a country..."}
                        <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="overflow-y-auto p-0">
                    <Command>
                        <CommandInput placeholder="Search country..." />
                        <CommandList>
                            <CommandEmpty>No country found.</CommandEmpty>
                            <CommandGroup>
                                {countryList.map((c) => (
                                    <CommandItem
                                        key={c.label}
                                        value={c.label}
                                        onSelect={handleSelect}
                                    >
                                        <CheckIcon
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                country === c.label
                                                    ? "opacity-100"
                                                    : "opacity-0"
                                            )}
                                        />
                                        {c.label}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {errors.country && (
                <p className="text-sm text-red-500">
                    {errors.country.message as string}
                </p>
            )}
        </div>
    );
}
