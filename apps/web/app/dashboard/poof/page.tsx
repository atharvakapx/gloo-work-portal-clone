"use client";

import {
    CampaignFilters,
    type CampaignFilters as CampaignFiltersType,
} from "@/components/poof/campaign-filters";
import { CampaignSort } from "@/components/poof/campaign-sort";
import { CampaignStatusToggle } from "@/components/poof/campaign-status-toggle";
import { CreateCampaign } from "@/components/poof/create-campaign";
import { RenderCampaign } from "@/components/poof/render-campaign";
import { useCampaigns } from "@/hooks/campaigns/useCampaigns";
import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import type { Campaign } from "@gloo-work-portal/api-types";
import type { Filter, Search, Sort } from "@gloo-work-portal/types/api";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search as SearchIcon } from "lucide-react";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useMemo, useState } from "react";

export default function PoofTrackerPage() {
    const [searchInput, setSearchInput] = useState("");
    const debouncedSearchInput = useDebounce(searchInput, 250);

    const [statusTab, setStatusTab] = useQueryState(
        "status",
        parseAsStringEnum<"active" | "archived">([
            "active",
            "archived",
        ]).withDefault("active")
    );

    const [fieldFilters, setFieldFilters] = useState<CampaignFiltersType>({
        status: [],
        billingStatus: [],
    });

    const [sort, setSort] = useState<Sort | undefined>(undefined);

    // Build search object
    const search: Search | undefined = useMemo(() => {
        if (!debouncedSearchInput) return undefined;
        return {
            by: "clientName", // This is just a placeholder, backend handles client/project search
            value: debouncedSearchInput,
        };
    }, [debouncedSearchInput]);

    // Build filter object
    const filter: Filter | undefined = useMemo(() => {
        const conditions = [];

        // Add status filter for active/archived tab
        if (statusTab === "archived") {
            conditions.push({
                field: "status",
                operator: "eq" as const,
                value: "ended",
            });
        } else {
            // For active, exclude ended campaigns
            conditions.push({
                field: "status",
                operator: "ne" as const,
                value: "ended",
            });

            // Add field filter conditions for status (only if not archived)
            if (fieldFilters.status.length > 0) {
                // Filter by selected statuses, but exclude "ended"
                const activeStatuses = fieldFilters.status.filter(
                    (s) => s !== "ended"
                );
                if (activeStatuses.length > 0) {
                    conditions.push({
                        field: "status",
                        operator: "in" as const,
                        value: activeStatuses,
                    });
                }
            }
        }

        if (fieldFilters.billingStatus.length > 0) {
            conditions.push({
                field: "billingStatus",
                operator: "in" as const,
                value: fieldFilters.billingStatus,
            });
        }

        // Only return filter if there are conditions
        if (conditions.length === 0) {
            return undefined;
        }

        return {
            conditions,
            logic: "and" as const,
        };
    }, [statusTab, fieldFilters]);

    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useCampaigns({
        search,
        sort,
        filter,
    });

    const { ref } = useInfiniteScrollTrigger({
        fetchNextPage,
    });

    // Flatten the pages and deduplicate by campaign id
    const allCampaigns =
        data?.pages
            ?.flatMap((page) => page.campaigns)
            ?.reduce((unique, campaign) => {
                if (!unique.find((c) => c.id === campaign.id)) {
                    unique.push(campaign);
                }
                return unique;
            }, [] as Campaign[]) ?? [];

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title and Add Button */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Poof Tracker</h1>

                    <div className="flex items-center gap-4">
                        <div className="flex w-full max-w-80 items-center gap-2">
                            <SearchIcon size={20} className="translate-x-10" />
                            <Input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full pl-10"
                                placeholder="Search by client or project name"
                            />
                        </div>
                        <CreateCampaign />
                    </div>
                </div>

                {/* Tabs, Filters, and Sort */}
                <div className="flex w-full items-center justify-between gap-4 px-8 pb-6">
                    <div className="flex items-center gap-3">
                        <CampaignStatusToggle
                            status={statusTab}
                            onStatusChange={setStatusTab}
                        />
                        <CampaignFilters
                            value={fieldFilters}
                            onChange={setFieldFilters}
                        />
                        <CampaignSort value={sort} onChange={setSort} />
                    </div>
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto">
                {isLoading ? (
                    <PageLoading />
                ) : isError ? (
                    <PageError />
                ) : (
                    <div className="p-8 pt-4">
                        {/* render campaigns */}
                        <div className="flex w-full flex-col gap-6">
                            {allCampaigns?.map((c) => (
                                <RenderCampaign key={c.id} campaign={c} />
                            ))}
                        </div>

                        {hasNextPage && (
                            <div className="flex justify-center py-4">
                                <button
                                    ref={ref}
                                    onClick={() => fetchNextPage()}
                                    disabled={
                                        !hasNextPage || isFetchingNextPage
                                    }
                                    className="px-4 py-2 text-sm text-gray-400 disabled:opacity-50"
                                >
                                    {isFetchingNextPage
                                        ? "Loading more..."
                                        : "Load More"}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
