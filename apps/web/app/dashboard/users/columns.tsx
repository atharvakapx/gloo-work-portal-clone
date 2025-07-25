import { UserActionCell } from "@/components/users/user-action-cell";
import type { User } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

const profileImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export const columns: ColumnDef<User>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => (
            <Link href={`/dashboard/users/${original.id}`}>
                <div className="flex items-center gap-2">
                    <Avatar className="size-6">
                        <AvatarImage
                            src={original.image?.url ?? profileImg}
                            alt="profile"
                        />
                        <AvatarFallback>
                            {original.name?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                    </Avatar>

                    <h6 className="hover:underline">
                        {original.name || "Unknown User"}
                    </h6>
                </div>
            </Link>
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
