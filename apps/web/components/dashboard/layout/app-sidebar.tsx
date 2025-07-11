"use client";

import {
    IconDashboard,
    IconFolder,
    IconListDetails,
} from "@tabler/icons-react";
import * as React from "react";

import { NavMain } from "@/components/dashboard/layout/nav-main";
import { NavUser } from "@/components/dashboard/layout/nav-user";
import { useSession } from "@/lib/auth";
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
        icon: IconDashboard,
    },
    {
        title: "Submit Expenses",
        url: "/dashboard/submit-expenses",
        icon: IconListDetails,
    },
    {
        title: "Password Manager",
        url: "/dashboard/password-manager",
        icon: IconFolder,
    },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { data: session } = useSession();

    // if (!session?.user) {
    //     return null;
    // }

    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarContent>
                <NavMain items={navMain} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser
                    user={{
                        avatar: session?.user?.image ?? profileImg,
                        email: session?.user?.email ?? "hello@gmail.com",
                        name: session?.user?.name ?? "John Deo",
                    }}
                />
            </SidebarFooter>
        </Sidebar>
    );
}
