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
    useSidebar,
} from "@gloo-work-portal/ui/components/sidebar";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@gloo-work-portal/ui/components/tooltip";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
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
    const { state } = useSidebar();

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
        <Tooltip delayDuration={500}>
            <TooltipTrigger asChild>
                <div className="flex cursor-not-allowed items-center gap-2 opacity-50">
                    {item.icon && <item.icon className="h-4 w-4" />}

                    <span>{item.title}</span>

                    <Lock className="ml-auto h-4 w-4" />
                </div>
            </TooltipTrigger>

            <TooltipContent>
                You don&apos;t have access to this app. Please ask admin to
                provide you access.
            </TooltipContent>
        </Tooltip>
    );
}
