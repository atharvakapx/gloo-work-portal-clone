// "use client";

// import {
//     IconChevronLeft,
//     IconChevronRight,
//     IconChevronsLeft,
//     IconChevronsRight,
// } from "@tabler/icons-react";
// import {
//     type ColumnDef,
//     type ColumnFiltersState,
//     flexRender,
//     getCoreRowModel,
//     getFacetedRowModel,
//     getFacetedUniqueValues,
//     getFilteredRowModel,
//     getPaginationRowModel,
//     getSortedRowModel,
//     type SortingState,
//     useReactTable,
//     type VisibilityState,
// } from "@tanstack/react-table";
// import * as React from "react";

// import { Button } from "./button";
// import { Label } from "./label";
// import {
//     Select,
//     SelectContent,
//     SelectItem,
//     SelectTrigger,
//     SelectValue,
// } from "./select";
// import {
//     Table,
//     TableBody,
//     TableCell,
//     TableHead,
//     TableHeader,
//     TableRow,
// } from "./table";
// import { Tabs, TabsContent } from "./tabs";

// interface DataTableProps<TData, TValue> {
//     columns: ColumnDef<TData, TValue>[];
//     data: TData[];
// }

// export function DataTable({ data, columns }: DataTableProps<TData, TValue>) {
//     const [rowSelection, setRowSelection] = React.useState({});
//     const [columnVisibility, setColumnVisibility] =
//         React.useState<VisibilityState>({});
//     const [columnFilters, setColumnFilters] =
//         React.useState<ColumnFiltersState>([]);
//     const [sorting, setSorting] = React.useState<SortingState>([]);
//     const [pagination, setPagination] = React.useState({
//         pageIndex: 0,
//         pageSize: 10,
//     });

//     const table = useReactTable({
//         data,
//         columns,
//         state: {
//             sorting,
//             columnVisibility,
//             rowSelection,
//             columnFilters,
//             pagination,
//         },
//         enableRowSelection: true,
//         onRowSelectionChange: setRowSelection,
//         onSortingChange: setSorting,
//         onColumnFiltersChange: setColumnFilters,
//         onColumnVisibilityChange: setColumnVisibility,
//         onPaginationChange: setPagination,
//         getCoreRowModel: getCoreRowModel(),
//         getFilteredRowModel: getFilteredRowModel(),
//         getPaginationRowModel: getPaginationRowModel(),
//         getSortedRowModel: getSortedRowModel(),
//         getFacetedRowModel: getFacetedRowModel(),
//         getFacetedUniqueValues: getFacetedUniqueValues(),
//     });

//     return (

//                     <Table>
//                         <TableHeader className="bg-muted sticky top-0 z-10">
//                             {table.getHeaderGroups().map((headerGroup) => (
//                                 <TableRow key={headerGroup.id}>
//                                     {headerGroup.headers.map((header) => {
//                                         return (
//                                             <TableHead
//                                                 key={header.id}
//                                                 colSpan={header.colSpan}
//                                             >
//                                                 {header.isPlaceholder
//                                                     ? null
//                                                     : flexRender(
//                                                           header.column
//                                                               .columnDef.header,
//                                                           header.getContext()
//                                                       )}
//                                             </TableHead>
//                                         );
//                                     })}
//                                 </TableRow>
//                             ))}
//                         </TableHeader>
//                         <TableBody className="**:data-[slot=table-cell]:first:w-8">
//                             {table.getRowModel().rows?.length ? (
//                                 table.getRowModel().rows.map((row) => (
//                                     <TableRow
//                                         key={row.id}
//                                         className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:opacity-80"
//                                     >
//                                         {row.getVisibleCells().map((cell) => (
//                                             <TableCell key={cell.id}>
//                                                 {flexRender(
//                                                     cell.column.columnDef.cell,
//                                                     cell.getContext()
//                                                 )}
//                                             </TableCell>
//                                         ))}
//                                     </TableRow>
//                                 ))
//                             ) : (
//                                 <TableRow>
//                                     <TableCell
//                                         colSpan={columns.length}
//                                         className="h-24 text-center"
//                                     >
//                                         No results.
//                                     </TableCell>
//                                 </TableRow>
//                             )}
//                         </TableBody>
//                     </Table>

"use client";

import {
    type ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@gloo-work-portal/ui/components/table";

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
}

export function DataTable<TData, TValue>({
    columns,
    data,
}: DataTableProps<TData, TValue>) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader className="bg-muted sticky top-0 z-10">
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header) => {
                                return (
                                    <TableHead key={header.id}>
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef
                                                      .header,
                                                  header.getContext()
                                              )}
                                    </TableHead>
                                );
                            })}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow
                                key={row.id}
                                data-state={row.getIsSelected() && "selected"}
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id}>
                                        {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext()
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell
                                colSpan={columns.length}
                                className="h-24 text-center"
                            >
                                No results.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}
