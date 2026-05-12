import { UserActionCell } from "@/components/users/user-action-cell";
import type { User } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Capitalize, getInitials } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<User>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => (
            <div className="flex items-center gap-2">
                <Avatar className="size-6">
                    <AvatarImage
                        src={original.image?.url ?? undefined}
                        alt="profile"
                    />
                    <AvatarFallback className="text-[10px]">
                        {getInitials(original.name)}
                    </AvatarFallback>
                </Avatar>

                <h6 className="hover:underline">
                    {original.name || "Unknown User"}
                </h6>
            </div>
        ),
    },
    {
        accessorKey: "email",
        header: "Email",
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.type)}
            </span>
        ),
    },
    {
        accessorKey: "department",
        header: "Department",
        cell: ({ row: { original } }) => original.department?.name || "N/A",
    },
    {
        accessorKey: "role",
        header: "Role",
        cell: ({ row: { original } }) => original.role || "N/A",
    },
    {
        accessorKey: "discordUsername",
        header: "Discord",
        cell: ({ row: { original } }) => original.discordUsername || "N/A",
    },
    {
        id: "action",
        cell: ({ row }) => <UserActionCell user={row.original} />,
    },
];
