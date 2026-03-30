import { LeadActionCell } from "@/components/leads/lead-action-cell";
import { SortableHeader } from "@/components/shared/sortable-header";
import type { Lead } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Lead>[] = [
    {
        accessorKey: "projectName",
        header: "Project",
        cell: ({ row: { original } }) => (
            <div className="max-w-40 truncate font-medium">
                {original.projectName || "General Lead"}
            </div>
        ),
    },
    {
        accessorKey: "companyName",
        header: "Company",
        cell: ({ row: { original } }) => original.companyName,
    },
    {
        accessorKey: "contactName",
        header: "Contact",
        cell: ({ row: { original } }) => (
            <div className="flex flex-col">
                <span className="font-medium">{original.contactName}</span>
                {original.contactEmail && (
                    <span className="text-muted-foreground text-xs">
                        {original.contactEmail}
                    </span>
                )}
            </div>
        ),
    },
    {
        accessorKey: "owner",
        header: "Owner",
        cell: ({ row: { original } }) => original.owner.name,
    },
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row: { original } }) => (
            <span
                className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium",
                    {
                        "border-blue-200 bg-blue-50 text-blue-800":
                            original.status === "new",
                        "border-yellow-200 bg-yellow-50 text-yellow-800":
                            original.status === "qualified",
                        "border-purple-200 bg-purple-50 text-purple-800":
                            original.status === "in_progress",
                        "border-orange-200 bg-orange-50 text-orange-800":
                            original.status === "with_client",
                        "border-green-200 bg-green-50 text-green-800":
                            original.status === "won",
                        "border-red-200 bg-red-50 text-red-800":
                            original.status === "lost",
                        "border-gray-200 bg-gray-50 text-gray-800":
                            original.status === "ghosted",
                    }
                )}
            >
                {Capitalize(original.status.replace("_", " "))}
            </span>
        ),
    },
    {
        accessorKey: "classification",
        header: "Classification",
        cell: ({ row: { original } }) => (
            <span
                className={cn(
                    "rounded-full border px-2 py-0.5 text-xs font-semibold",
                    original.classification === "project"
                        ? "bg-destructive text-destructive-foreground border-destructive"
                        : "bg-primary text-primary-foreground border-primary"
                )}
            >
                {Capitalize(original.classification)}
            </span>
        ),
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row: { original } }) => Capitalize(original.type),
    },
    {
        accessorKey: "confidence",
        header: () => (
            <SortableHeader label="Confidence" columnKey="confidence" />
        ),
        cell: ({ row: { original } }) => (
            <div className="flex items-center gap-2">
                <div className="bg-muted h-2 w-12 overflow-hidden rounded-full">
                    <div
                        className="bg-primary h-full transition-all"
                        style={{ width: `${original.confidence}%` }}
                    />
                </div>
                <span className="text-sm">{original.confidence}%</span>
            </div>
        ),
    },
    {
        accessorKey: "estimatedValue",
        header: () => (
            <SortableHeader label="Value" columnKey="estimatedValue" />
        ),
        cell: ({ row: { original } }) =>
            original.estimatedValue
                ? `$${Number(original.estimatedValue).toLocaleString()}`
                : "N/A",
    },
    {
        accessorKey: "estimatedCloseDate",
        header: () => (
            <SortableHeader label="Close Date" columnKey="estimatedCloseDate" />
        ),
        cell: ({ row: { original } }) =>
            original.estimatedCloseDate
                ? formatDate(new Date(original.estimatedCloseDate))
                : "N/A",
    },
    {
        accessorKey: "createdAt",
        header: () => (
            <SortableHeader label="Created Date" columnKey="createdAt" />
        ),
        cell: ({ row: { original } }) =>
            formatDate(new Date(original.createdAt)),
    },
    {
        id: "action",
        cell: ({ row }) => <LeadActionCell lead={row.original} />,
    },
];
