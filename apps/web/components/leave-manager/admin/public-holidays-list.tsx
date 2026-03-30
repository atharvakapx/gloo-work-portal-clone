"use client";

import {
    useCreatePublicHoliday,
    useDeletePublicHoliday,
    usePublicHolidays,
    useUpdatePublicHoliday,
} from "@/hooks/leaves";
import type { PublicHoliday } from "@gloo-work-portal/api-types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    ALL_REGIONS_VALUE,
    SUPPORTED_COUNTRIES,
} from "@gloo-work-portal/constants/db";
import { IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect, useState } from "react";

type HolidayFormData = {
    name: string;
    date: string;
    country: string;
};

const COUNTRIES = [
    { value: ALL_REGIONS_VALUE, label: "All Regions" },
    ...Object.entries(SUPPORTED_COUNTRIES).map(([code, name]) => ({
        value: code,
        label: name,
    })),
];

function HolidayFormDialog({
    open,
    onClose,
    onSubmit,
    initialData,
    isLoading,
}: {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: HolidayFormData) => void;
    initialData?: Partial<HolidayFormData>;
    isLoading: boolean;
}) {
    const [name, setName] = useState(initialData?.name ?? "");
    const [date, setDate] = useState(initialData?.date ?? "");
    const [country, setCountry] = useState(initialData?.country ?? "SG");

    useEffect(() => {
        setName(initialData?.name ?? "");
        setDate(initialData?.date ?? "");
        setCountry(initialData?.country ?? "SG");
    }, [initialData]);

    function handleSubmit() {
        onSubmit({ name, date, country });
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {initialData
                            ? "Edit Public Holiday"
                            : "Add Public Holiday"}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., New Year's Day"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Date</Label>
                        <DatePicker
                            selected={date ? new Date(date) : undefined}
                            onSelect={(d) => {
                                setDate(d ? toUTCDateOnlyISOString(d) : "");
                            }}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Country</Label>
                        <Select value={country} onValueChange={setCountry}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                            <SelectContent>
                                {COUNTRIES.map((c) => (
                                    <SelectItem key={c.value} value={c.value}>
                                        {c.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        isLoading={isLoading}
                        disabled={!name || !date || !country}
                    >
                        {initialData ? "Update" : "Add"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function PublicHolidaysList() {
    const [year, setYear] = useState(new Date().getFullYear());
    const [country, setCountry] = useState<string>("all");
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [editingHoliday, setEditingHoliday] = useState<PublicHoliday | null>(
        null
    );
    const [deletingHoliday, setDeletingHoliday] =
        useState<PublicHoliday | null>(null);

    const { data, isLoading, isError } = usePublicHolidays({
        year,
        country: country === "all" ? undefined : country,
    });
    const { mutateAsync: createHoliday, isPending: isCreating } =
        useCreatePublicHoliday();
    const { mutateAsync: updateHoliday, isPending: isUpdating } =
        useUpdatePublicHoliday();
    const { mutateAsync: deleteHoliday } = useDeletePublicHoliday();

    async function handleCreate(formData: HolidayFormData) {
        const toast = new ToastNotification("create-holiday");

        try {
            toast.loading("Creating public holiday");
            const response = await createHoliday(formData);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Public holiday created!");
            setShowAddDialog(false);
        } catch (error) {
            toast.error("Failed to create public holiday", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleUpdate(formData: HolidayFormData) {
        if (!editingHoliday) return;

        const toast = new ToastNotification("update-holiday");

        try {
            toast.loading("Updating public holiday");
            const response = await updateHoliday({
                id: editingHoliday.id,
                ...formData,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Public holiday updated!");
            setEditingHoliday(null);
        } catch (error) {
            toast.error("Failed to update public holiday", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleDelete() {
        if (!deletingHoliday) return;

        const toast = new ToastNotification("delete-holiday");

        try {
            toast.loading("Deleting public holiday");
            const response = await deleteHoliday(deletingHoliday.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Public holiday deleted!");
            setDeletingHoliday(null);
        } catch (error) {
            toast.error("Failed to delete public holiday", {
                description: getErrorMessage(error),
            });
        }
    }

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Select
                        value={year.toString()}
                        onValueChange={(v) => setYear(parseInt(v))}
                    >
                        <SelectTrigger className="w-[120px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[2024, 2025, 2026].map((y) => (
                                <SelectItem key={y} value={y.toString()}>
                                    {y}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={country} onValueChange={setCountry}>
                        <SelectTrigger className="w-[160px]">
                            <SelectValue placeholder="All Countries" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Countries</SelectItem>
                            {Object.entries(SUPPORTED_COUNTRIES).map(
                                ([code, name]) => (
                                    <SelectItem key={code} value={code}>
                                        {name}
                                    </SelectItem>
                                )
                            )}
                        </SelectContent>
                    </Select>
                </div>

                <Button onClick={() => setShowAddDialog(true)}>
                    <IconPlus className="mr-2 h-4 w-4" />
                    Add Holiday
                </Button>
            </div>

            {data?.holidays.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-muted-foreground">
                        No public holidays found for {year}.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {data?.holidays.map((holiday) => (
                        <Card key={holiday.id}>
                            <CardHeader className="flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-lg">
                                        {holiday.name}
                                    </CardTitle>
                                    <CardDescription>
                                        {format(
                                            new Date(holiday.date),
                                            "MMMM d, yyyy"
                                        )}{" "}
                                        -{" "}
                                        {COUNTRIES.find(
                                            (c) => c.value === holiday.country
                                        )?.label || holiday.country}
                                    </CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setEditingHoliday(holiday)
                                        }
                                    >
                                        <IconEdit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setDeletingHoliday(holiday)
                                        }
                                    >
                                        <IconTrash className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            )}

            <HolidayFormDialog
                open={showAddDialog}
                onClose={() => setShowAddDialog(false)}
                onSubmit={handleCreate}
                isLoading={isCreating}
            />

            {editingHoliday && (
                <HolidayFormDialog
                    key={editingHoliday.id}
                    open={!!editingHoliday}
                    onClose={() => setEditingHoliday(null)}
                    onSubmit={handleUpdate}
                    initialData={{
                        name: editingHoliday.name,
                        date: editingHoliday.date,
                        country: editingHoliday.country,
                    }}
                    isLoading={isUpdating}
                />
            )}

            <AlertDialog
                open={!!deletingHoliday}
                onOpenChange={() => setDeletingHoliday(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete Public Holiday
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete &quot;
                            {deletingHoliday?.name}&quot;? This action cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
