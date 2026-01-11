"use client";

import type { Task } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { MoreVertical, Pencil } from "lucide-react";
import { useState } from "react";
import { UpdateTask } from "./update-task";

type TaskActionCellProps = {
    task: Task;
    canEdit?: boolean;
};

export function TaskActionCell({ task, canEdit = true }: TaskActionCellProps) {
    const [openUpdate, setOpenUpdate] = useState(false);

    // Don't render anything if user cannot edit
    if (!canEdit) {
        return null;
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setOpenUpdate(true);
                        }}
                    >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit Task
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <div onClick={(e) => e.stopPropagation()}>
                <UpdateTask
                    open={openUpdate}
                    defaultData={task}
                    setOpen={(v) => setOpenUpdate(v)}
                />
            </div>
        </>
    );
}
