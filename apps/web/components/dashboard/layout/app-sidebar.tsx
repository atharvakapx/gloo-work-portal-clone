"use client";

import { IconBook, IconKey, IconReceipt, IconUsers } from "@tabler/icons-react";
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
        icon: IconBook,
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
        title: "Submit Expenses",
        url: "/dashboard/submit-expenses",
        icon: IconReceipt,
        items: [
            {
                title: "Create Expense",
                url: "/create-expense",
            },
            {
                title: "View Expenses",
                url: "/view-expenses",
            },
        ],
    },
    {
        title: "Password Manager",
        url: "/dashboard/password-manager",
        icon: IconKey,
    },
    {
        title: "Manage Users",
        url: "/dashboard/users",
        icon: IconUsers,
        items: [
            {
                title: "Add User",
                url: "/create-user",
            },
            {
                title: "View Users",
                url: "/view-users",
            },
        ],
    },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { data: session } = useSession();

    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarContent>
                <NavMain items={navMain} />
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
