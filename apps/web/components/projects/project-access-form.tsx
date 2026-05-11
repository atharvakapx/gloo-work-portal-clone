import type { Project } from "@gloo-work-portal/api-types";
import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { CreateProjectAccessSchema } from "@gloo-work-portal/validators/project-access";
import { X } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import {
    Controller,
    useFieldArray,
    useFormContext,
    type FieldErrors,
    type UseFieldArrayReturn,
} from "react-hook-form";
import { ReplaceDepartmentDialog } from "./replace-department-dialog";
import { SelectDepartment } from "./select-department";
import { SelectUser } from "./select-user";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

type FieldArraysContextValue = {
    items: UseFieldArrayReturn<CreateProjectAccessSchema, "items", "id">;
    departments: UseFieldArrayReturn<
        CreateProjectAccessSchema,
        "departments",
        "id"
    >;
};

const ProjectAccessFieldsContext =
    createContext<FieldArraysContextValue | null>(null);

function useProjectAccessFields() {
    const ctx = useContext(ProjectAccessFieldsContext);
    if (!ctx) {
        throw new Error(
            "useProjectAccessFields must be used inside ProjectAccessFieldsProvider"
        );
    }
    return ctx;
}

export function ProjectAccessFieldsProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { control } = useFormContext<CreateProjectAccessSchema>();

    const items = useFieldArray({
        control,
        name: "items",
    });

    const departments = useFieldArray({
        control,
        name: "departments",
    });

    return (
        <ProjectAccessFieldsContext.Provider value={{ items, departments }}>
            {children}
        </ProjectAccessFieldsContext.Provider>
    );
}

export function ProjectAccessFormActions() {
    const { items, departments } = useProjectAccessFields();

    return (
        <div className="flex flex-wrap gap-2">
            <Button
                type="button"
                variant="outline"
                onClick={() =>
                    items.append({
                        userId: "",
                        accessType: undefined,
                        access: true,
                        bHours: 0,
                        nbHours: 0,
                    })
                }
                className="w-fit"
            >
                + Add User
            </Button>

            <Button
                type="button"
                variant="outline"
                onClick={() =>
                    departments.append({
                        departmentId: "",
                        access: true,
                        bHours: 0,
                        nbHours: 0,
                    })
                }
                className="w-fit"
            >
                + Add Department
            </Button>
        </div>
    );
}

export function ProjectAccessForm({ defaultData }: { defaultData: Project }) {
    const {
        control,
        formState: { errors },
        watch,
        register,
    } = useFormContext();

    const {
        items: {
            fields: itemFields,
            append: appendItem,
            update: updateItem,
            remove: removeItem,
        },
        departments: {
            fields: departmentFields,
            update: updateDepartment,
            remove: removeDepartment,
        },
    } = useProjectAccessFields();

    const items = watch("items") ?? [];
    const departments = watch("departments") ?? [];

    const [replaceTargetIndex, setReplaceTargetIndex] = useState<number | null>(
        null
    );

    function softRemoveItem(index: number) {
        const current = items[index];
        if (!current?.userId) {
            removeItem(index);
        } else {
            updateItem(index, { ...current, access: false });
        }
    }

    function softRemoveDepartment(index: number) {
        const current = departments[index];
        if (!current?.departmentId) {
            removeDepartment(index);
        } else {
            updateDepartment(index, { ...current, access: false });
        }
    }

    function handleReplaceApply(
        deptIndex: number,
        users: { userId: string; bHours: number; nbHours: number }[]
    ) {
        const dept = departments[deptIndex];
        if (!dept) return;

        // Mark dept row for revoke if it had been persisted; otherwise just remove.
        if (dept.departmentId) {
            updateDepartment(deptIndex, { ...dept, access: false });
        } else {
            removeDepartment(deptIndex);
        }

        for (const u of users) {
            appendItem({
                userId: u.userId,
                accessType: PROJECT_ACCESS_TYPES.TEAM,
                access: true,
                bHours: u.bHours,
                nbHours: u.nbHours,
            });
        }
    }

    const visibleItems = itemFields.filter(
        (_, idx) => items?.[idx]?.access !== false
    );

    const visibleDepartments = departmentFields.filter(
        (_, idx) => departments?.[idx]?.access !== false
    );

    const currentUserIds = items
        .filter(
            (item: { access?: boolean; userId?: string }) =>
                item.access !== false && item.userId
        )
        .map((item: { userId?: string }) => item.userId as string);

    const currentDepartmentIds = departments
        .filter(
            (d: { access?: boolean; departmentId?: string }) =>
                d.access !== false && d.departmentId
        )
        .map((d: { departmentId?: string }) => d.departmentId as string);

    const replaceTargetDept =
        replaceTargetIndex !== null
            ? departments[replaceTargetIndex]
            : undefined;

    const replaceTargetName =
        replaceTargetDept?.departmentId &&
        defaultData.teamDepartments?.find(
            (t) => t.department.id === replaceTargetDept.departmentId
        )?.department.name;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <Label>Project</Label>
                <span className="font-medium">{defaultData.title}</span>
            </div>

            <div className="flex flex-col gap-8">
                {visibleItems.map((item) => {
                    const realIndex = itemFields.findIndex(
                        (f) => f.id === item.id
                    );

                    return (
                        <div
                            key={item.id}
                            className="grid w-full grid-cols-11 gap-4"
                        >
                            <div className="col-span-4 flex flex-col gap-2">
                                <Label htmlFor="userId">Select User</Label>

                                <SelectUser
                                    index={realIndex}
                                    defaultUser={
                                        defaultData?.team?.[realIndex]?.user
                                    }
                                    excludeUserIds={currentUserIds}
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "userId"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "userId"
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <Label>Access</Label>

                                <Controller
                                    control={control}
                                    name={`items.${realIndex}.accessType`}
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                        >
                                            <SelectTrigger className="w-full cursor-pointer">
                                                <SelectValue placeholder="Select access type" />
                                            </SelectTrigger>

                                            <SelectContent className="max-h-40 w-full overflow-y-auto">
                                                {Object.entries(
                                                    PROJECT_ACCESS_TYPES
                                                ).map(([label, value]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {Capitalize(label)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "accessType"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "accessType"
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`bHours-${realIndex}`}>
                                    Billable Hours (B)
                                </Label>
                                <Input
                                    id={`bHours-${realIndex}`}
                                    {...register(`items.${realIndex}.bHours`, {
                                        valueAsNumber: true,
                                    })}
                                    type="number"
                                    placeholder="e.g. 2"
                                    min={0}
                                    step="0.25"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "bHours"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "bHours"
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`nbHours-${realIndex}`}>
                                    Non-Billable Hours (NB)
                                </Label>
                                <Input
                                    id={`nbHours-${realIndex}`}
                                    {...register(`items.${realIndex}.nbHours`, {
                                        valueAsNumber: true,
                                    })}
                                    type="number"
                                    placeholder="e.g. 1.5"
                                    min={0}
                                    step="0.25"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    realIndex,
                                    "nbHours"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "nbHours"
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="col-span-1 flex items-start justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => softRemoveItem(realIndex)}
                                    className="mt-5"
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </div>
                    );
                })}

                {visibleDepartments.length > 0 && (
                    <div className="text-muted-foreground border-t pt-4 text-xs font-medium uppercase tracking-wide">
                        Department placeholders
                    </div>
                )}

                {visibleDepartments.map((dept) => {
                    const realIndex = departmentFields.findIndex(
                        (f) => f.id === dept.id
                    );

                    const defaultDept = defaultData.teamDepartments?.find(
                        (t) =>
                            t.department.id ===
                            departments?.[realIndex]?.departmentId
                    )?.department;

                    return (
                        <div
                            key={dept.id}
                            className="grid w-full grid-cols-11 gap-4"
                        >
                            <div className="col-span-4 flex flex-col gap-2">
                                <Label>Select Department</Label>

                                <SelectDepartment
                                    index={realIndex}
                                    defaultDepartment={defaultDept}
                                    excludeDepartmentIds={currentDepartmentIds}
                                />

                                {getItemError(
                                    errors.departments as
                                        | FieldErrors[]
                                        | undefined,
                                    realIndex,
                                    "departmentId"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.departments as
                                                | FieldErrors[]
                                                | undefined,
                                            realIndex,
                                            "departmentId"
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`dept-bHours-${realIndex}`}>
                                    Billable Hours (B)
                                </Label>
                                <Input
                                    id={`dept-bHours-${realIndex}`}
                                    {...register(
                                        `departments.${realIndex}.bHours`,
                                        { valueAsNumber: true }
                                    )}
                                    type="number"
                                    placeholder="e.g. 20"
                                    min={0}
                                    step="0.25"
                                />
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <Label htmlFor={`dept-nbHours-${realIndex}`}>
                                    Non-Billable Hours (NB)
                                </Label>
                                <Input
                                    id={`dept-nbHours-${realIndex}`}
                                    {...register(
                                        `departments.${realIndex}.nbHours`,
                                        { valueAsNumber: true }
                                    )}
                                    type="number"
                                    placeholder="e.g. 10"
                                    min={0}
                                    step="0.25"
                                />
                            </div>

                            <div className="col-span-2 flex items-end">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setReplaceTargetIndex(realIndex)
                                    }
                                    disabled={
                                        !departments?.[realIndex]?.departmentId
                                    }
                                    className="w-full"
                                >
                                    Replace
                                </Button>
                            </div>

                            <div className="col-span-1 flex items-start justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                        softRemoveDepartment(realIndex)
                                    }
                                    className="mt-5"
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </div>
                    );
                })}

                {errors.items && typeof errors.items?.message === "string" && (
                    <p className="text-sm text-red-500">
                        {errors.items.message}
                    </p>
                )}
            </div>

            {replaceTargetIndex !== null && replaceTargetDept && (
                <ReplaceDepartmentDialog
                    open
                    onOpenChange={(open) => {
                        if (!open) setReplaceTargetIndex(null);
                    }}
                    departmentName={replaceTargetName ?? "Department"}
                    sourceBHours={Number(replaceTargetDept.bHours) || 0}
                    sourceNbHours={Number(replaceTargetDept.nbHours) || 0}
                    excludeUserIds={currentUserIds}
                    onApply={(users) => {
                        handleReplaceApply(replaceTargetIndex, users);
                        setReplaceTargetIndex(null);
                    }}
                />
            )}
        </div>
    );
}
