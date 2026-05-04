"use client";

import { useUnreadAnnouncements } from "@/hooks/announcements/useUnreadAnnouncements";
import { useAccessControl } from "@/hooks/general/useAccessControl";
import { useTeamRuleSections } from "@/hooks/team-rules/useTeamRuleSections";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type {
    AppAccessTypeValue,
    AppValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@gloo-work-portal/ui/components/collapsible";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    useSidebar,
} from "@gloo-work-portal/ui/components/sidebar";
import { useHash } from "@gloo-work-portal/ui/hooks/use-hash";
import { ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SidebarItem, SidebarSubItem } from "./sidebar-items";

export function NavMain({
    items,
    appAccessMap,
    currentUserRole,
}: {
    items: SidebarItem[];
    appAccessMap: Record<AppValue, AppAccessTypeValue>;
    currentUserRole: UserTypeValue;
}) {
    const pathname = usePathname();
    const hash = useHash();
    const { state } = useSidebar();
    const hasHouseRulesAccess =
        currentUserRole === USER_TYPES.ADMIN || !!appAccessMap[APPS.TEAM_RULES];
    const { data: teamRuleSections } = useTeamRuleSections({
        enabled: hasHouseRulesAccess,
    });
    const hasAnnouncementsAccess =
        currentUserRole === USER_TYPES.ADMIN ||
        !!appAccessMap[APPS.ANNOUNCEMENTS];
    const { data: unreadAnnouncements } = useUnreadAnnouncements({
        enabled: hasAnnouncementsAccess,
    });
    const unreadCount = unreadAnnouncements?.length ?? 0;

    const fullUrl = `${pathname}${hash}`;

    const { canAccessItem, getVisibleSubItems } = useAccessControl(
        currentUserRole,
        appAccessMap
    );

    // Inject dynamic sub-items for items with dynamicItems: true
    const resolvedItems = items.map((item) => {
        if (!item.dynamicItems) return item;

        const dynamicSubItems: SidebarSubItem[] = (
            teamRuleSections?.sections ?? []
        ).map((section) => ({
            title: section.tabTitle,
            url: `#${section.slug}`,
        }));

        return {
            ...item,
            items: [...dynamicSubItems, ...(item.items ?? [])],
        };
    });

    return (
        <SidebarGroup>
            <SidebarGroupContent className="flex flex-col gap-2">
                <SidebarMenu>
                    {resolvedItems.map((item) => {
                        const hasChildren = !!item.items?.length;
                        const isParentActive = hasChildren
                            ? pathname === item.url ||
                              pathname.startsWith(item.url + "/")
                            : pathname === item.url;

                        const hasSubItems = hasChildren;

                        // Check parent access
                        const isParentAccessible = canAccessItem(item);

                        if (
                            !item.appKey &&
                            item.requiredLevel === APP_ACCESS_TYPES.ADMIN &&
                            currentUserRole !== USER_TYPES.ADMIN
                        ) {
                            return null;
                        }

                        // If item has sub-items, render differently based on sidebar state
                        if (hasSubItems) {
                            // ✅ If it has sub-items → filter visible ones
                            const visibleSubItems = getVisibleSubItems(item);

                            // detect active sub
                            const isAnySubActive = visibleSubItems.some(
                                (subItem) =>
                                    fullUrl === `${item.url}${subItem.url}` ||
                                    fullUrl.startsWith(
                                        `${item.url}${subItem.url}`
                                    )
                            );

                            // If sidebar is collapsed, show dropdown menu
                            if (state === "collapsed") {
                                return (
                                    <SidebarMenuItem key={item.title}>
                                        {!isParentAccessible ? (
                                            <LockedItem item={item} />
                                        ) : (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <SidebarMenuButton
                                                        tooltip={item.title}
                                                        isActive={
                                                            isAnySubActive
                                                        }
                                                        className="cursor-pointer"
                                                    >
                                                        {item.icon && (
                                                            <item.icon />
                                                        )}
                                                        <span>
                                                            {item.title}
                                                        </span>
                                                        {item.appKey ===
                                                            APPS.ANNOUNCEMENTS &&
                                                            unreadCount > 0 && (
                                                                <span className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1 text-xs font-medium text-white">
                                                                    {
                                                                        unreadCount
                                                                    }
                                                                </span>
                                                            )}
                                                    </SidebarMenuButton>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent
                                                    side="right"
                                                    sideOffset={8}
                                                    align="start"
                                                    className="ml-2 space-y-1"
                                                >
                                                    {visibleSubItems.map(
                                                        (subItem) => {
                                                            const subFullUrl = `${item.url}${subItem.url}`;
                                                            const isSubActive =
                                                                fullUrl ===
                                                                subFullUrl;

                                                            return (
                                                                <DropdownMenuItem
                                                                    key={
                                                                        subItem.title
                                                                    }
                                                                    asChild
                                                                >
                                                                    <Link
                                                                        href={
                                                                            subFullUrl
                                                                        }
                                                                        className={`cursor-pointer ${
                                                                            isSubActive
                                                                                ? "bg-accent text-accent-foreground"
                                                                                : ""
                                                                        }`}
                                                                    >
                                                                        {
                                                                            subItem.title
                                                                        }
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                            );
                                                        }
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                    </SidebarMenuItem>
                                );
                            }

                            // If sidebar is expanded, show normal collapsible
                            return (
                                <Collapsible
                                    key={item.title}
                                    asChild
                                    className="group/collapsible"
                                    defaultOpen={isAnySubActive}
                                >
                                    <SidebarMenuItem>
                                        <CollapsibleTrigger asChild>
                                            {!isParentAccessible ? (
                                                <LockedItem item={item} />
                                            ) : (
                                                <Link
                                                    href={
                                                        visibleSubItems[0]
                                                            ? `${item.url}${visibleSubItems[0].url}`
                                                            : item.url
                                                    }
                                                >
                                                    <SidebarMenuButton
                                                        tooltip={item.title}
                                                        isActive={
                                                            isAnySubActive
                                                        }
                                                        className="cursor-pointer"
                                                    >
                                                        {item.icon && (
                                                            <item.icon />
                                                        )}
                                                        <span>
                                                            {item.title}
                                                        </span>
                                                        {item.appKey ===
                                                            APPS.ANNOUNCEMENTS &&
                                                            unreadCount > 0 && (
                                                                <span className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1 text-xs font-medium text-white">
                                                                    {
                                                                        unreadCount
                                                                    }
                                                                </span>
                                                            )}
                                                        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                    </SidebarMenuButton>
                                                </Link>
                                            )}
                                        </CollapsibleTrigger>

                                        {isParentAccessible &&
                                        visibleSubItems.length > 0 ? (
                                            <CollapsibleContent className="mt-1.5">
                                                <SidebarMenuSub>
                                                    {visibleSubItems?.map(
                                                        (subItem) => {
                                                            const subFullUrl = `${item.url}${subItem.url}`;
                                                            const isSubActive =
                                                                fullUrl ===
                                                                subFullUrl;

                                                            return (
                                                                <SidebarMenuSubItem
                                                                    key={
                                                                        subItem.title
                                                                    }
                                                                >
                                                                    <SidebarMenuSubButton
                                                                        asChild
                                                                        isActive={
                                                                            isSubActive
                                                                        }
                                                                    >
                                                                        <Link
                                                                            href={
                                                                                subFullUrl
                                                                            }
                                                                        >
                                                                            <span>
                                                                                {
                                                                                    subItem.title
                                                                                }
                                                                            </span>
                                                                        </Link>
                                                                    </SidebarMenuSubButton>
                                                                </SidebarMenuSubItem>
                                                            );
                                                        }
                                                    )}
                                                </SidebarMenuSub>
                                            </CollapsibleContent>
                                        ) : null}
                                    </SidebarMenuItem>
                                </Collapsible>
                            );
                        }

                        // If no sub-items, render simple button
                        return (
                            <SidebarMenuItem key={item.title}>
                                {isParentAccessible ? (
                                    <SidebarMenuButton
                                        isActive={isParentActive}
                                        tooltip={item.title}
                                        asChild
                                    >
                                        <Link href={item.url}>
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                ) : (
                                    <LockedItem item={item} />
                                )}
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
}

function LockedItem({ item }: { item: SidebarItem }) {
    return (
        <SidebarMenuButton
            tooltip="You don't have access to this app. Please ask admin to provide you access."
            className="cursor-not-allowed opacity-50"
        >
            {item.icon && <item.icon />}
            <span>{item.title}</span>
            <Lock className="ml-auto h-4 w-4" />
        </SidebarMenuButton>
    );
}
