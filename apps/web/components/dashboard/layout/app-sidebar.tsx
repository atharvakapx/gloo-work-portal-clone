"use client";

import * as React from "react";

import { NavMain } from "@/components/dashboard/layout/nav-main";
import { NavUser } from "@/components/dashboard/layout/nav-user";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarTrigger,
} from "@gloo-work-portal/ui/components/sidebar";
import { RouteGuard } from "./RouteGuard";
import { SIDEBAR_FOOTER_ITEMS, SIDEBAR_ITEMS } from "./sidebar-items";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { data: session } = useSession();
    const { data } = useUser(session?.user.id as string);

    const [appAccessMap, setAppAccessMap] = React.useState<Record<
        AppValue,
        AppAccessTypeValue
    > | null>(null);

    React.useEffect(() => {
        if (data) {
            setAppAccessMap(mapAppAccesses(data.appAccesses));
        }
    }, [data]);

    if (!data) {
        return;
    }

    if (!appAccessMap) {
        return null;
    }

    return (
        <Sidebar
            collapsible="icon"
            className="sidebar-mobile-override !block"
            {...props}
        >
            <RouteGuard
                currentUserRole={data.type}
                currentUserId={data.id}
                appAccessMap={appAccessMap}
            />

            <SidebarHeader>
                <SidebarTrigger />
            </SidebarHeader>

            <SidebarContent>
                <NavMain
                    items={SIDEBAR_ITEMS}
                    appAccessMap={appAccessMap}
                    currentUserRole={data?.type}
                />

                <NavMain
                    items={SIDEBAR_FOOTER_ITEMS}
                    appAccessMap={appAccessMap}
                    currentUserRole={data?.type}
                />
            </SidebarContent>

            <SidebarFooter>
                <NavUser user={data} />
            </SidebarFooter>
        </Sidebar>
    );
}
