"use client";

import { APP_ACCESS_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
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
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from "@gloo-work-portal/ui/components/sidebar";
import { useHash } from "@gloo-work-portal/ui/hooks/use-hash";
import { type Icon } from "@tabler/icons-react";
import { ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type SidebarItem = {
    title: string;
    url: string;
    icon?: Icon;
    appKey?: AppValue;
    requiredLevel?: AppAccessTypeValue;
    items?: {
        title: string;
        url: string;
        requiredLevel?: AppAccessTypeValue;
    }[];
};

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

    const fullUrl = `${pathname}${hash}`;

    // Helper to check if user can access an item
    function canAccess({
        appKey,
        requiredLevel,
    }: {
        appKey?: AppValue;
        requiredLevel?: AppAccessTypeValue;
    }): boolean {
        // If global ADMIN → allow all
        if (currentUserRole === USER_TYPES.ADMIN) return true;

        // If no appKey (role-only check)
        if (!appKey) {
            if (requiredLevel === APP_ACCESS_TYPES.ADMIN) return false; // only admin role can see
            return true;
        }

        const userAccess = appAccessMap[appKey];
        if (!userAccess) return false;

        // Required level = USER → any access works
        if (!requiredLevel || requiredLevel === APP_ACCESS_TYPES.USER)
            return true;

        // Required ADMIN → must have ADMIN access
        return userAccess === APP_ACCESS_TYPES.ADMIN;
    }

    return (
        <SidebarGroup>
            <SidebarGroupContent className="flex flex-col gap-2">
                <SidebarMenu>
                    {items.map((item) => {
                        const isParentActive =
                            pathname === item.url ||
                            pathname.startsWith(item.url + "/");

                        const hasSubItems = !!item.items?.length;

                        const subItemsWithFullUrl = item.items?.map(
                            (subItem) => ({
                                ...subItem,
                                fullUrl: `${item.url}${subItem.url}`,
                            })
                        );

                        const isAnySubActive = subItemsWithFullUrl?.some(
                            (subItem) =>
                                fullUrl === subItem.fullUrl ||
                                fullUrl.startsWith(subItem.fullUrl)
                        );

                        // Check parent access
                        const parentAccessible = canAccess({
                            appKey: item.appKey,
                            requiredLevel: item.requiredLevel,
                        });

                        if (
                            !item.appKey &&
                            item.requiredLevel === APP_ACCESS_TYPES.ADMIN &&
                            currentUserRole !== USER_TYPES.ADMIN
                        ) {
                            return null;
                        }

                        // Filtered sub-items → hides admin-only if only user access
                        const visibleSubItems = subItemsWithFullUrl?.filter(
                            (subItem) =>
                                canAccess({
                                    appKey: item.appKey,
                                    requiredLevel: subItem.requiredLevel,
                                })
                        );

                        // If item has sub-items, render as Collapsible
                        if (hasSubItems) {
                            const locked = !parentAccessible;

                            return (
                                <Collapsible
                                    key={item.title}
                                    asChild
                                    className="group/collapsible"
                                    defaultOpen={isAnySubActive}
                                >
                                    <SidebarMenuItem>
                                        <CollapsibleTrigger asChild>
                                            {locked ? (
                                                <div
                                                    className="flex cursor-not-allowed items-center gap-2 opacity-50"
                                                    title="You don’t have access. Ask admin."
                                                >
                                                    {item.icon && <item.icon />}
                                                    <span>{item.title}</span>
                                                    <Lock className="ml-auto h-4 w-4" />
                                                </div>
                                            ) : (
                                                <Link
                                                    href={
                                                        item.items?.[0]
                                                            ? `${item.url}${item.items[0].url}`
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
                                                        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                    </SidebarMenuButton>
                                                </Link>
                                            )}
                                        </CollapsibleTrigger>

                                        {!locked && visibleSubItems?.length ? (
                                            <CollapsibleContent className="mt-1.5">
                                                <SidebarMenuSub>
                                                    {visibleSubItems?.map(
                                                        (subItem) => {
                                                            const isSubActive =
                                                                fullUrl ===
                                                                subItem.fullUrl;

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
                                                                                subItem.fullUrl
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

                        // If no sub-items, just simple item
                        const locked = !parentAccessible;

                        // If no sub-items, render simple button
                        return (
                            <SidebarMenuItem key={item.title}>
                                {locked ? (
                                    <div
                                        className="flex cursor-not-allowed items-center gap-2 opacity-50"
                                        title="You don’t have access. Ask admin."
                                    >
                                        {item.icon && <item.icon />}
                                        <span>{item.title}</span>
                                        <Lock className="ml-auto h-4 w-4" />
                                    </div>
                                ) : (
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
                                )}
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
}
