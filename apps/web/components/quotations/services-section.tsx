"use client";

import { useServices } from "@/hooks/services/useServices";
import type { Service } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@gloo-work-portal/ui/components/collapsible";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";
import { GlassCard } from "../ui/glass";

export function ServicesSection() {
    const { data, isLoading, isError } = useServices({
        noPagination: true,
    });

    const { watch, setValue } = useFormContext();

    const selectedServices = (watch("services") as Service[]) || [];

    // State management
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [expandedCategories, setExpandedCategories] = useState<
        Record<string, boolean>
    >({});

    // Debounce search query
    const debouncedSearchQuery = useDebounce(searchQuery, 500);

    // Extract unique categories - must be before early returns
    const categories = useMemo(() => {
        if (!data?.services) return [];

        const categoryMap = new Map<
            string,
            { id: string; name: string; count: number }
        >();

        data.services.forEach((service) => {
            const categoryId = service.category.id;
            const categoryName = service.category.name;

            if (categoryMap.has(categoryId)) {
                const existing = categoryMap.get(categoryId)!;
                existing.count += 1;
            } else {
                categoryMap.set(categoryId, {
                    id: categoryId,
                    name: categoryName,
                    count: 1,
                });
            }
        });

        return Array.from(categoryMap.values()).sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }, [data?.services]);

    // Initialize expanded categories (all expanded by default) - must be before early returns
    useEffect(() => {
        if (
            Object.keys(expandedCategories).length === 0 &&
            categories.length > 0
        ) {
            const initialExpanded: Record<string, boolean> = {};
            categories.forEach((cat) => {
                initialExpanded[cat.id] = true;
            });
            setExpandedCategories(initialExpanded);
        }
    }, [categories, expandedCategories]);

    // Filter services based on search and category filters - must be before early returns
    const filteredServices = useMemo(() => {
        if (!data?.services) return [];

        return data.services.filter((service) => {
            // Search filter
            const searchLower = debouncedSearchQuery.toLowerCase();
            const matchesSearch =
                debouncedSearchQuery === "" ||
                service.name.toLowerCase().includes(searchLower) ||
                service.description?.toLowerCase().includes(searchLower) ||
                service.category.name.toLowerCase().includes(searchLower);

            // Category filter
            const matchesCategory =
                selectedCategories.length === 0 ||
                selectedCategories.includes(service.category.id);

            return matchesSearch && matchesCategory;
        });
    }, [data?.services, debouncedSearchQuery, selectedCategories]);

    // Group filtered services by category - must be before early returns
    const groupedServices = useMemo(() => {
        const grouped: Record<string, Service[]> = {};

        filteredServices.forEach((service) => {
            const categoryId = service.category.id;
            if (!grouped[categoryId]) {
                grouped[categoryId] = [];
            }
            grouped[categoryId].push(service);
        });

        return grouped;
    }, [filteredServices]);

    if (isLoading) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError) {
        return <PageError />;
    }

    if (!data || !data.services) {
        return null;
    }

    // Check if all categories are selected (treat as "All" selected)
    // "All" is selected when: no filter (empty array) OR all categories are selected
    const isAllSelected =
        selectedCategories.length === 0 ||
        (selectedCategories.length === categories.length &&
            categories.length > 0);

    // Toggle category filter
    function handleCategoryToggle(categoryId: string) {
        setSelectedCategories((prev) => {
            if (prev.includes(categoryId)) {
                const newSelection = prev.filter((id) => id !== categoryId);
                // If removing this category would leave us with all but one, that's fine
                return newSelection;
            } else {
                const newSelection = [...prev, categoryId];
                // If adding this category would select all categories, clear to show "All" state
                if (newSelection.length === categories.length) {
                    return [];
                }
                return newSelection;
            }
        });
    }

    // Toggle all categories
    function handleToggleAllCategories() {
        if (isAllSelected) {
            setSelectedCategories([]);
        } else {
            // When selecting "All", clear the array to show "All" state
            setSelectedCategories([]);
        }
    }

    // Toggle category expansion
    function handleToggleCategory(categoryId: string) {
        setExpandedCategories((prev) => ({
            ...prev,
            [categoryId]: !prev[categoryId],
        }));
    }

    // Clear search
    function handleClearSearch() {
        setSearchQuery("");
    }

    // Toggle service selection
    function handleToggle(service: Service) {
        const alreadySelected = selectedServices.some(
            (s) => s.id === service.id
        );
        const updated = alreadySelected
            ? selectedServices.filter((s) => s.id !== service.id)
            : [...selectedServices, service];
        setValue("services", updated);
    }

    const selectedCount = selectedServices.length;
    const hasActiveFilters =
        searchQuery !== "" || selectedCategories.length > 0;

    return (
        <div className="flex w-full flex-col gap-4">
            {/* Selected Services Indicator */}
            {selectedCount > 0 && (
                <div className="bg-primary/10 border-primary/20 flex items-center justify-between rounded-lg border p-3">
                    <span className="text-foreground text-sm font-medium">
                        {selectedCount} service{selectedCount !== 1 ? "s" : ""}{" "}
                        selected
                    </span>
                    <Badge variant="default" className="text-xs">
                        {selectedCount}
                    </Badge>
                </div>
            )}

            {/* Search Input */}
            <div className="relative">
                <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
                <Input
                    type="text"
                    placeholder="Search by service name, description, or category..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-card/30 border-border/40 focus:bg-card/60 pl-10 pr-10"
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
                        aria-label="Clear search"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            {/* Category Filter Chips */}
            {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant={isAllSelected ? "default" : "outline"}
                        size="sm"
                        onClick={handleToggleAllCategories}
                        className="text-xs"
                    >
                        All
                    </Button>
                    {categories.map((category) => {
                        // Don't highlight individual categories when "All" is selected
                        const isSelected =
                            !isAllSelected &&
                            selectedCategories.includes(category.id);
                        return (
                            <Button
                                key={category.id}
                                type="button"
                                variant={isSelected ? "default" : "outline"}
                                size="sm"
                                onClick={() =>
                                    handleCategoryToggle(category.id)
                                }
                                className="text-xs"
                            >
                                {category.name}
                                <Badge
                                    variant={
                                        isSelected ? "secondary" : "outline"
                                    }
                                    className="ml-1 text-xs"
                                >
                                    {category.count}
                                </Badge>
                            </Button>
                        );
                    })}
                </div>
            )}

            {/* Services List - Scrollable Container */}
            <div className="max-h-[600px] overflow-y-auto rounded-lg">
                {filteredServices.length === 0 ? (
                    // Empty State
                    <div className="bg-muted/50 border-border flex flex-col items-center justify-center rounded-lg border p-12 text-center">
                        <p className="text-muted-foreground mb-2 text-sm font-medium">
                            No services found
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {hasActiveFilters
                                ? "Try adjusting your search or category filters"
                                : "No services available"}
                        </p>
                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setSearchQuery("");
                                    setSelectedCategories([]);
                                }}
                                className="mt-4"
                            >
                                Clear all filters
                            </Button>
                        )}
                    </div>
                ) : (
                    // Grouped Services
                    <div className="flex flex-col gap-4">
                        {Object.entries(groupedServices)
                            .sort(([categoryIdA], [categoryIdB]) => {
                                const categoryA = categories.find(
                                    (c) => c.id === categoryIdA
                                );
                                const categoryB = categories.find(
                                    (c) => c.id === categoryIdB
                                );
                                return (
                                    categoryA?.name.localeCompare(
                                        categoryB?.name || ""
                                    ) || 0
                                );
                            })
                            .map(([categoryId, services]) => {
                                const category = categories.find(
                                    (c) => c.id === categoryId
                                );
                                const isExpanded =
                                    expandedCategories[categoryId] !== false;

                                return (
                                    <Collapsible
                                        key={categoryId}
                                        open={isExpanded}
                                        onOpenChange={() =>
                                            handleToggleCategory(categoryId)
                                        }
                                    >
                                        <CollapsibleTrigger asChild>
                                            <button
                                                type="button"
                                                className="bg-muted/50 border-border hover:bg-muted/70 flex w-full items-center justify-between rounded-lg border p-3 transition-colors"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="text-foreground font-semibold">
                                                        {category?.name}
                                                    </span>
                                                    <Badge
                                                        variant="secondary"
                                                        className="text-xs"
                                                    >
                                                        {services.length}
                                                    </Badge>
                                                </div>
                                                {isExpanded ? (
                                                    <ChevronUp className="text-muted-foreground size-4" />
                                                ) : (
                                                    <ChevronDown className="text-muted-foreground size-4" />
                                                )}
                                            </button>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent>
                                            <div className="mt-2 flex flex-col gap-3">
                                                {services.map((service) => {
                                                    const isSelected =
                                                        selectedServices.some(
                                                            (s) =>
                                                                s.id ===
                                                                service.id
                                                        );

                                                    return (
                                                        <GlassCard
                                                            key={service.id}
                                                            onClick={() =>
                                                                handleToggle(
                                                                    service
                                                                )
                                                            }
                                                            className={cn(
                                                                "flex cursor-pointer flex-col gap-5 border p-4 transition-colors",
                                                                isSelected
                                                                    ? "border-primary bg-primary/10"
                                                                    : "hover:bg-accent/20 border-border"
                                                            )}
                                                        >
                                                            {/* name | cost */}
                                                            <div className="flex items-center justify-between p-4">
                                                                <h3 className="text-foreground text-lg font-medium">
                                                                    {
                                                                        service.name
                                                                    }
                                                                </h3>

                                                                <span className="text-primary font-medium">
                                                                    S${" "}
                                                                    {formatNumber(
                                                                        service.agencyCost
                                                                    )}
                                                                </span>
                                                            </div>

                                                            {/* description */}
                                                            {service.description && (
                                                                <p className="text-muted-foreground text-sm">
                                                                    {
                                                                        service.description
                                                                    }
                                                                </p>
                                                            )}

                                                            {/* users */}
                                                            {service?.assignedUsers &&
                                                                service
                                                                    .assignedUsers
                                                                    .length >
                                                                    0 && (
                                                                    <div className="text-muted-foreground flex flex-col items-start gap-2">
                                                                        {service.assignedUsers.map(
                                                                            (
                                                                                user
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        user.userId
                                                                                    }
                                                                                    className="border-border flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                                                                                >
                                                                                    <h4>
                                                                                        {
                                                                                            user
                                                                                                .user
                                                                                                .name
                                                                                        }
                                                                                    </h4>
                                                                                    <div className="bg-accent/50 flex items-center gap-3 rounded-lg px-3 py-1 text-xs">
                                                                                        <span>
                                                                                            S
                                                                                            Hours:{" "}
                                                                                            {formatNumber(
                                                                                                user.sHours,
                                                                                                true,
                                                                                                1
                                                                                            )}
                                                                                        </span>
                                                                                        <span>
                                                                                            NS
                                                                                            Hours:{" "}
                                                                                            {formatNumber(
                                                                                                user.nsHours,
                                                                                                true,
                                                                                                1
                                                                                            )}
                                                                                        </span>
                                                                                    </div>
                                                                                </div>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                )}
                                                        </GlassCard>
                                                    );
                                                })}
                                            </div>
                                        </CollapsibleContent>
                                    </Collapsible>
                                );
                            })}
                    </div>
                )}
            </div>
        </div>
    );
}
