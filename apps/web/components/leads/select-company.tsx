import { useClients } from "@/hooks/clients/useClients";
import type { Lead } from "@gloo-work-portal/api-types";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
} from "@gloo-work-portal/ui/components/popover";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectCompany({ defaultData }: { defaultData?: Lead }) {
    const [query, setQuery] = useState(defaultData?.companyName ?? "");
    const [open, setOpen] = useState(false);
    const suppressSearchRef = useRef(!!defaultData?.companyName);

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useClients(
        {
            search: {
                by: "organizationName",
                value: debouncedQuery,
            },
        },
        debouncedQuery.length > 0 && !suppressSearchRef.current
    );

    // Reset suppress flag when debounced query changes from a real user keystroke
    useEffect(() => {
        suppressSearchRef.current = false;
    }, [debouncedQuery]);

    const clients = searchResults?.clients ?? [];

    // Show popover when there are results and user is actively typing
    useEffect(() => {
        if (
            clients.length > 0 &&
            query.length > 0 &&
            !suppressSearchRef.current
        ) {
            setOpen(true);
        } else {
            setOpen(false);
        }
    }, [clients.length, query]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setQuery(value);
        setValue("companyName", value, { shouldValidate: true });
    };

    const handleSelect = (clientId: string) => {
        const client = clients.find((c) => c.id === clientId);
        if (!client) return;

        const name = client.organizationName ?? "";

        // Suppress search so selecting doesn't re-trigger the dropdown
        suppressSearchRef.current = true;
        setQuery(name);
        setOpen(false);

        setValue("companyName", name, { shouldValidate: true });
        setValue("companyUrl", client.website ?? "");

        const primaryContact =
            client.clientContacts?.find((c) => c.isPrimary) ??
            client.clientContacts?.[0];

        if (primaryContact) {
            setValue("contactName", primaryContact.name ?? "", {
                shouldValidate: true,
            });
            setValue("contactEmail", primaryContact.email ?? "");
        }
    };

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="companyName">Company Name *</Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverAnchor asChild>
                    <Input
                        id="companyName"
                        value={query}
                        onChange={handleInputChange}
                        placeholder="Enter company name"
                        autoComplete="off"
                    />
                </PopoverAnchor>

                <PopoverContent
                    className="w-[var(--radix-popper-anchor-width)] p-0"
                    align="start"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                >
                    {isLoading ? (
                        <div className="flex items-center justify-center p-4">
                            <Spinner size="sm" />
                        </div>
                    ) : (
                        <ul className="max-h-60 overflow-y-auto py-1">
                            {clients.map((client) => (
                                <li key={client.id}>
                                    <button
                                        type="button"
                                        className="hover:bg-accent w-full px-3 py-2 text-left text-sm"
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            handleSelect(client.id);
                                        }}
                                    >
                                        {client.organizationName ?? "Unknown"}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </PopoverContent>
            </Popover>

            {errors.companyName && (
                <p className="text-sm text-red-500">
                    {errors.companyName.message as string}
                </p>
            )}
        </div>
    );
}
