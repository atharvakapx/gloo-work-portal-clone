"use client";

import {
    IconCamera,
    IconDashboard,
    IconDatabase,
    IconFileAi,
    IconFileDescription,
    IconFileWord,
    IconFolder,
    IconHelp,
    IconListDetails,
    IconReport,
    IconSearch,
    IconSettings,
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

const data = {
    navMain: [
        {
            title: "House Rules",
            url: "/house-rules",
            icon: IconDashboard,
        },
        {
            title: "Submit Expenses",
            url: "submit-expenses",
            icon: IconListDetails,
        },
        {
            title: "Password Manager",
            url: "/password-manager",
            icon: IconFolder,
        },
    ],
    navClouds: [
        {
            title: "Capture",
            icon: IconCamera,
            isActive: true,
            url: "#",
            items: [
                {
                    title: "Active Proposals",
                    url: "#",
                },
                {
                    title: "Archived",
                    url: "#",
                },
            ],
        },
        {
            title: "Proposal",
            icon: IconFileDescription,
            url: "#",
            items: [
                {
                    title: "Active Proposals",
                    url: "#",
                },
                {
                    title: "Archived",
                    url: "#",
                },
            ],
        },
        {
            title: "Prompts",
            icon: IconFileAi,
            url: "#",
            items: [
                {
                    title: "Active Proposals",
                    url: "#",
                },
                {
                    title: "Archived",
                    url: "#",
                },
            ],
        },
    ],
    navSecondary: [
        {
            title: "Settings",
            url: "#",
            icon: IconSettings,
        },
        {
            title: "Get Help",
            url: "#",
            icon: IconHelp,
        },
        {
            title: "Search",
            url: "#",
            icon: IconSearch,
        },
    ],
    documents: [
        {
            name: "Data Library",
            url: "#",
            icon: IconDatabase,
        },
        {
            name: "Reports",
            url: "#",
            icon: IconReport,
        },
        {
            name: "Word Assistant",
            url: "#",
            icon: IconFileWord,
        },
    ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { data: session } = useSession();

    // if (!session?.user) {
    //     return null;
    // }

    return (
        <Sidebar collapsible="offcanvas" {...props}>
            {/* <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="data-[slot=sidebar-menu-button]:!p-1.5"
                        >
                            <a href="#">
                                <IconInnerShadowTop className="!size-5" />
                                <span className="text-base font-semibold">
                                    gloo
                                </span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader> */}

            <SidebarContent>
                <NavMain items={data.navMain} />
                {/* <NavDocuments items={data.documents} /> */}
                {/* <NavSecondary items={data.navSecondary} className="mt-auto" /> */}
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
