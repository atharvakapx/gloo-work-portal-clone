"use client";

import { type Icon } from "@tabler/icons-react";
import { usePathname } from "next/navigation";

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
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export function NavMain({
    items,
}: {
    items: {
        title: string;
        url: string;
        icon?: Icon;
        items?: {
            title: string;
            url: string;
        }[];
    }[];
}) {
    const pathname = usePathname();
    const hash = useHash();

    const fullUrl = `${pathname}${hash}`;
    console.log({ fullUrl });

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

                        // If item has sub-items, render as Collapsible
                        if (hasSubItems) {
                            return (
                                <Collapsible
                                    key={item.title}
                                    asChild
                                    className="group/collapsible"
                                    defaultOpen={isAnySubActive}
                                >
                                    <SidebarMenuItem>
                                        <CollapsibleTrigger asChild>
                                            <Link
                                                href={
                                                    item.items?.[0]
                                                        ? `${item.url}${item.items[0].url}`
                                                        : item.url
                                                }
                                            >
                                                <SidebarMenuButton
                                                    tooltip={item.title}
                                                    isActive={isAnySubActive}
                                                    className="cursor-pointer"
                                                >
                                                    {item.icon && <item.icon />}
                                                    <span>{item.title}</span>
                                                    <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                </SidebarMenuButton>
                                            </Link>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent className="mt-1.5">
                                            <SidebarMenuSub>
                                                {subItemsWithFullUrl?.map(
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
                                    </SidebarMenuItem>
                                </Collapsible>
                            );
                        }

                        // If no sub-items, render simple button
                        return (
                            <SidebarMenuItem key={item.title}>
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
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
}
