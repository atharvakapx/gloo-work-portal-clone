"use client";

import { useAccessControl } from "@/hooks/general/useAccessControl";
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

    const { canAccessItem, getVisibleSubItems } = useAccessControl(
        currentUserRole,
        appAccessMap
    );

    return (
        <SidebarGroup>
            <SidebarGroupContent className="flex flex-col gap-2">
                <SidebarMenu>
                    {items.map((item) => {
                        const isParentActive =
                            pathname === item.url ||
                            pathname.startsWith(item.url + "/");

                        const hasSubItems = !!item.items?.length;

                        // Check parent access
                        const isParentAccessible = canAccessItem(item);

                        if (
                            !item.appKey &&
                            item.requiredLevel === APP_ACCESS_TYPES.ADMIN &&
                            currentUserRole !== USER_TYPES.ADMIN
                        ) {
                            return null;
                        }

                        // If item has sub-items, render as Collapsible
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
                                                <div
                                                    className="flex cursor-not-allowed items-center gap-2 opacity-50"
                                                    title="You don't have access to this app. Please ask admin to provide you access"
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
                                    <div
                                        className="flex cursor-not-allowed items-center gap-2 opacity-50"
                                        title="You don't have access to this app. Please ask admin to provide you access"
                                    >
                                        {item.icon && <item.icon />}
                                        <span>{item.title}</span>
                                        <Lock className="ml-auto h-4 w-4" />
                                    </div>
                                )}
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
}
