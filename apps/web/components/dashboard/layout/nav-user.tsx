"use client";

import { signOut } from "@/lib/auth";
import type { User } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@gloo-work-portal/ui/components/sidebar";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconDotsVertical, IconLogout } from "@tabler/icons-react";
import { ShieldCheck, User as UserIcon } from "lucide-react";
import Link from "next/link";

const profileImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export function NavUser({ user }: { user: User }) {
    const { isMobile } = useSidebar();

    async function logoutHandler() {
        const toast = new ToastNotification("logout");
        try {
            toast.loading("Logging out...");

            await signOut();

            toast.success("Logged out successfully");
        } catch (error) {
            toast.error("Error logging out", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground items-end"
                        >
                            <Avatar className="h-8 w-8 rounded-lg">
                                <AvatarImage
                                    src={user.image.url ?? profileImg}
                                    alt={user.name}
                                />
                                <AvatarFallback className="rounded-lg">
                                    CN
                                </AvatarFallback>
                            </Avatar>

                            <div className="grid flex-1 text-left text-sm leading-tight">
                                {user.type === USER_TYPES.ADMIN && (
                                    <span className="mb-1 flex items-center gap-1 text-yellow-600">
                                        <ShieldCheck className="size-4" />
                                        <span className="text-xs">ADMIN</span>
                                    </span>
                                )}

                                <span className="flex items-center gap-2 truncate font-medium">
                                    {user.name}
                                </span>
                                <span className="text-muted-foreground truncate text-xs">
                                    {user.email}
                                </span>
                            </div>

                            <IconDotsVertical className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                        side={isMobile ? "bottom" : "right"}
                        align="end"
                        sideOffset={4}
                    >
                        <DropdownMenuLabel className="p-0 font-normal">
                            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                <Avatar className="h-8 w-8 rounded-lg">
                                    <AvatarImage
                                        src={user.image.url ?? profileImg}
                                        alt={user.name}
                                    />
                                    <AvatarFallback className="rounded-lg">
                                        CN
                                    </AvatarFallback>
                                </Avatar>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">
                                        {user.name}
                                    </span>
                                    <span className="text-muted-foreground truncate text-xs">
                                        {user.email}
                                    </span>
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                href={`/dashboard/users/${user.id}`}
                                className="cursor-pointer"
                            >
                                <UserIcon />
                                My Profile
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onClick={logoutHandler}
                            className="cursor-pointer"
                        >
                            <IconLogout />
                            Log out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
