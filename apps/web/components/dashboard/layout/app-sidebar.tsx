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
} from "@gloo-work-portal/ui/components/sidebar";
import { RouteGuard } from "./RouteGuard";
import { SIDEBAR_ITEMS } from "./sidebar-items";

const profileImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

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
        <Sidebar collapsible="offcanvas" {...props}>
            <RouteGuard
                currentUserRole={data.type}
                appAccessMap={appAccessMap}
            />

            <SidebarContent>
                <NavMain
                    items={SIDEBAR_ITEMS}
                    appAccessMap={appAccessMap}
                    currentUserRole={data?.type}
                />
            </SidebarContent>

            <SidebarFooter>
                <NavUser
                    user={{
                        avatar: session?.user?.image ?? profileImg,
                        email: session?.user?.email ?? "hello@example.com",
                        name: session?.user?.name ?? "John Doe",
                    }}
                />
            </SidebarFooter>
        </Sidebar>
    );
}
