"use client";

import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { Lead } from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { Eye, MoreHorizontal, Pencil } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { UpdateLead } from "./update-lead";

type LeadActionCellProps = {
    lead: Lead;
};

export function LeadActionCell({ lead }: LeadActionCellProps) {
    const [showUpdate, setShowUpdate] = useState(false);
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const isAdmin = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.SALES_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    return (
        <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {isAdmin && (
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowUpdate(true);
                            }}
                            className="cursor-pointer"
                        >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href={`/dashboard/leads/${lead.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {isAdmin && (
                <UpdateLead
                    open={showUpdate}
                    defaultData={lead}
                    setOpen={setShowUpdate}
                />
            )}
        </div>
    );
}
