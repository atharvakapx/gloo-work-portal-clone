"use client";

import type { Department } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { MoreHorizontal, Pencil } from "lucide-react";
import { useState } from "react";
import { UpdateDepartment } from "./update-department";

export function DepartmentActionCell({
    department,
}: {
    department: Department;
}) {
    const [openUpdate, setOpenUpdate] = useState(false);
    // const [openAccess, setOpenAccess] = useState(false);

    return (
        <>
            <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                setOpenUpdate(true);
                            }}
                        >
                            <Pencil className="h-4 w-4" />
                            Edit
                        </DropdownMenuItem>

                        {/* <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                setOpenAccess(true);
                            }}
                        >
                            <Key className="h-4 w-4" />
                            Access
                        </DropdownMenuItem> */}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Wrap modals to prevent overlay clicks from bubbling */}
            <div onClick={(e) => e.stopPropagation()}>
                <UpdateDepartment
                    open={openUpdate}
                    defaultData={department}
                    setOpen={(v) => setOpenUpdate(v)}
                />

                {/* <UserAccess
                    open={openAccess}
                    defaultData={user}
                    setOpen={(v) => setOpenAccess(v)}
                /> */}
            </div>
        </>
    );
}
