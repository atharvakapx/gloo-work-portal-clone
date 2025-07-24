"use client";

import { IconBook, IconKey, IconReceipt, IconUsers } from "@tabler/icons-react";
import * as React from "react";

import { NavMain } from "@/components/dashboard/layout/nav-main";
import { NavUser } from "@/components/dashboard/layout/nav-user";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
} from "@gloo-work-portal/ui/components/sidebar";

const profileImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

const navMain = [
    {
        title: "House Rules",
        url: "/dashboard/house-rules",
        icon: IconBook,
        appKey: APPS.HOUSE_RULES,
        requiredLevel: APP_ACCESS_TYPES.USER,
        items: [
            {
                title: "Basic Guidelines",
                url: "#basic-guidelines",
            },
            {
                title: "Public Holidays",
                url: "#public-holidays",
            },
            {
                title: "Work Tools",
                url: "#work-tools",
            },
            {
                title: "Singapore Team",
                url: "#singapore-team",
            },
            {
                title: "Remote Teams",
                url: "#remote-teams",
            },
            {
                title: "Raises & Bonuses",
                url: "#raises-and-bonuses",
            },
            {
                title: "Expense Claims",
                url: "#expense-claims",
            },
            {
                title: "Hardware Policy",
                url: "#hardware-policy",
            },
        ],
    },
    {
        title: "Expenses",
        url: "/dashboard/expenses",
        icon: IconReceipt,
        appKey: APPS.SUBMIT_EXPENSE_FORM,
        items: [
            {
                title: "View Expenses",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Submit Expense",
                url: "/create",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "View All Expenses",
                url: "/all",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Password Manager",
        url: "/dashboard/password-manager",
        icon: IconKey,
        appKey: APPS.PASSWORD_MANAGER,
        requiredLevel: APP_ACCESS_TYPES.ADMIN,
    },
    {
        title: "Manage Users",
        url: "/dashboard/users",
        icon: IconUsers,
        requiredLevel: APP_ACCESS_TYPES.ADMIN,
        items: [
            {
                title: "View Users",
                url: "",
            },
        ],
    },
];

// Helper to convert array from API into lookup map
function mapAppAccesses(
    appAccesses?: { app: AppValue; accessType: AppAccessTypeValue }[]
): Record<AppValue, AppAccessTypeValue> {
    if (!appAccesses) return {} as Record<AppValue, AppAccessTypeValue>;

    return appAccesses.reduce(
        (acc, entry) => {
            acc[entry.app] = entry.accessType;
            return acc;
        },
        {} as Record<AppValue, AppAccessTypeValue>
    );
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { data: session } = useSession();
    const { data } = useUser(session?.user.id as string);

    const [appAccessMap, setAppAccessMap] = React.useState<
        Record<AppValue, AppAccessTypeValue>
    >({});

    React.useEffect(() => {
        if (data) {
            const updatedData = mapAppAccesses(data.appAccesses);
            setAppAccessMap(updatedData);
        }
    }, [data]);

    if (!data) {
        return;
    }

    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarContent>
                <NavMain
                    items={navMain}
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
