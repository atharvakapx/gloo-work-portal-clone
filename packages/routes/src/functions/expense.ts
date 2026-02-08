import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    APPS,
    APP_ACCESS_TYPES,
    NOTIFICATION_TYPES,
    UPLOAD_STATUSES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    expenseItemsTable,
    expenseTable,
    projectTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewExpenseItem } from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import { getNextMonday } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { SQL, and, eq, inArray, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getExpenseSelect() {
    return {
        id: expenseTable.id,
        submittedBy: {
            id: users.id,
            name: users.name,
        },
        type: expenseTable.type,
        totalAmount: expenseTable.totalAmount,
        paymentDate: expenseTable.paymentDate,
        projectId: expenseTable.projectId,
        project: {
            id: projectTable.id,
            title: projectTable.title,
        },
        description: expenseTable.description,
        isPaid: expenseTable.isPaid,
        paidOn: expenseTable.paidOn,
    };
}

function getExpenseItemSelect() {
    return {
        id: expenseItemsTable.id,
        amount: expenseItemsTable.amount,
        description: expenseItemsTable.description,
        file: {
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
            url: sql`null`,
        },
        includeGst: expenseItemsTable.includeGst,
    };
}

export async function getAllExpenses(params: ApiParams) {
    const { sort, search } = params;

    const query = db
        .select(getExpenseSelect())
        .from(expenseTable)
        .leftJoin(projectTable, eq(expenseTable.projectId, projectTable.id))
        .innerJoin(users, eq(expenseTable.submittedBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    const searchWhere = buildSearchQuery({
        table: expenseTable,
        search,
        searchColumns: ["type"],
    });

    // Combine search filter with isDeleted check
    const where = searchWhere
        ? and(searchWhere, eq(expenseTable.isDeleted, false))
        : eq(expenseTable.isDeleted, false);

    const sortingQuery = buildSortQuery({
        table: expenseTable,
        sort,
        sortColumns: ["type", "paymentDate"],
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const expenses = await query.where(where);

    const totalItemsCount = await getTotalCount({
        table: expenseTable,
        where,
    });

    return {
        expenses,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getAllExpensesOfUser(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { sort, search } = params;

    const searchWhere = buildSearchQuery({
        table: expenseTable,
        search,
        searchColumns: ["type"],
    });

    // Start with user filter and isDeleted check
    let defaultWhere: SQL<unknown> = and(
        eq(expenseTable.submittedBy, userId),
        eq(expenseTable.isDeleted, false)
    ) as SQL<unknown>;

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: expenseTable,
        sort,
        sortColumns: ["type", "paymentDate"],
    });

    const query = db
        .select(getExpenseSelect())
        .from(expenseTable)
        .leftJoin(projectTable, eq(expenseTable.projectId, projectTable.id))
        .innerJoin(users, eq(expenseTable.submittedBy, users.id))
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const expenses = await query;

    const totalItemsCount = await getTotalCount({
        table: expenseTable,
        where: defaultWhere,
    });

    return {
        expenses,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getAllExpensesOfProject(
    params: ApiParams,
    { projectId }: { projectId: string }
) {
    const { sort, search } = params;

    const searchWhere = buildSearchQuery({
        table: expenseTable,
        search,
        searchColumns: ["type"],
    });

    // Start with project filter and isDeleted check
    let defaultWhere: SQL<unknown> = and(
        eq(expenseTable.projectId, projectId),
        eq(expenseTable.isDeleted, false)
    ) as SQL<unknown>;

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: expenseTable,
        sort,
        sortColumns: ["type", "paymentDate"],
    });

    const query = db
        .select(getExpenseSelect())
        .from(expenseTable)
        .leftJoin(projectTable, eq(expenseTable.projectId, projectTable.id))
        .innerJoin(users, eq(expenseTable.submittedBy, users.id))
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const expenses = await query;

    const totalItemsCount = await getTotalCount({
        table: expenseTable,
        where: defaultWhere,
    });

    return {
        expenses,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getExpenseById(id: string) {
    const [expense] = await db
        .select(getExpenseSelect())
        .from(expenseTable)
        .leftJoin(projectTable, eq(expenseTable.projectId, projectTable.id))
        .innerJoin(users, eq(expenseTable.submittedBy, users.id))
        .where(and(eq(expenseTable.id, id), eq(expenseTable.isDeleted, false)));

    if (!expense) {
        return null;
    }

    const expenseItems = await db
        .select(getExpenseItemSelect())
        .from(expenseItemsTable)
        .leftJoin(uploadTable, eq(expenseItemsTable.fileId, uploadTable.id))
        .where(
            and(
                eq(expenseItemsTable.expenseId, id),
                eq(expenseItemsTable.isDeleted, false)
            )
        );

    const items = await Promise.all(
        expenseItems.map(async (item) => {
            if (!item.file?.key) {
                return {
                    ...item,
                    file: {
                        id: null,
                        key: null,
                        isPublic: null,
                        url: null,
                    },
                };
            }

            const fileUrl = await storage.getFileUrl({
                key: item.file.key,
                isPublic: item.file.isPublic,
            });

            return {
                ...item,
                file: {
                    ...item.file,
                    url: fileUrl,
                },
            };
        })
    );

    return {
        ...expense,
        items,
    };
}

export async function createExpense(
    data: CreateExpenseSchema & { submittedBy: string }
) {
    const totalAmount = data.items.reduce((acc, item) => acc + item.amount, 0);

    const paymentDate: Date = data.paymentDate || getNextMonday(new Date());

    for (const item of data.items) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
            .from(uploadTable)
            .where(eq(uploadTable.id, item.fileId));

        if (!upload) {
            throw new Error("Upload not found!");
        }

        const doesFileExist = await storage.doesFileExist({
            key: upload.key,
            isPublic: upload.isPublic,
        });

        if (!doesFileExist) {
            throw new Error("Upload not found!");
        }
    }

    const expense = await db.transaction(async (tx) => {
        const [expense] = await tx
            .insert(expenseTable)
            .values({
                paymentDate: paymentDate.toISOString(),
                type: data.type,
                submittedBy: data.submittedBy,
                totalAmount: totalAmount.toFixed(2),
                description: data.description,
                projectId: data.projectId,
                isPaid: false,
            })
            .returning({
                id: expenseTable.id,
            });

        const expenseItemsData = data.items.map((item) => {
            return {
                expenseId: expense.id,
                amount: item.amount.toString(),
                description: item.description,
                fileId: item.fileId,
                includeGst: item.includeGst ?? false,
            } satisfies NewExpenseItem;
        });

        await tx.insert(expenseItemsTable).values(expenseItemsData);

        await tx
            .update(uploadTable)
            .set({
                status: UPLOAD_STATUSES.UPLOADED,
            })
            .where(
                inArray(
                    uploadTable.id,
                    data.items.map((item) => item.fileId)
                )
            );

        return expense;
    });

    // Get submitter details
    const [submitter] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, data.submittedBy));

    // Notify all admins about new expense submission
    const adminAccessList = await db
        .select({ userId: appAccessTable.userId })
        .from(appAccessTable)
        .where(
            and(
                eq(appAccessTable.app, APPS.SUBMIT_EXPENSE_FORM),
                eq(appAccessTable.accessType, APP_ACCESS_TYPES.ADMIN)
            )
        );

    const adminUserIds = adminAccessList.map((a) => a.userId);

    if (adminUserIds.length > 0) {
        await notificationService.sendToUsers(adminUserIds, {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Expense Awaiting Approval",
            description: `${submitter?.name || "A team member"} submitted an expense of S$ ${formatNumber(totalAmount, true)} for your review.`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/expenses/all`,
            priority: "high",
        });
    }

    return expense;
}

export async function markExpenseAsPaid(id: string) {
    const [existingExpense] = await db
        .select({
            id: expenseTable.id,
            isPaid: expenseTable.isPaid,
            submittedBy: expenseTable.submittedBy,
            totalAmount: expenseTable.totalAmount,
        })
        .from(expenseTable)
        .where(and(eq(expenseTable.id, id), eq(expenseTable.isDeleted, false)));

    if (!existingExpense) {
        throw new Error("Expense not found!");
    }

    if (existingExpense.isPaid) {
        throw new Error("Expense already marked as paid!");
    }

    await db
        .update(expenseTable)
        .set({
            isPaid: true,
            paidOn: new Date(),
        })
        .where(eq(expenseTable.id, id));

    // Notify the submitter that their expense has been approved and paid
    await notificationService.sendToUser(existingExpense.submittedBy, {
        type: NOTIFICATION_TYPES.EXPENSES.EXPENSE_MARKED_AS_PAID,
        title: "Expense Approved & Paid",
        description: `Your expense of S$ ${formatNumber(Number(existingExpense.totalAmount), true)} has been approved and marked as paid`,
        link: `${API_ENV.WEBAPP_URL}/dashboard/expenses`,
        priority: "high",
    });

    return { id };
}

export async function deleteExpense(id: string, deletedBy: string) {
    const [existingExpense] = await db
        .select({
            id: expenseTable.id,
        })
        .from(expenseTable)
        .where(and(eq(expenseTable.id, id), eq(expenseTable.isDeleted, false)));

    if (!existingExpense) {
        throw new Error("Expense not found!");
    }

    // Soft delete expense items first
    await db
        .update(expenseItemsTable)
        .set({ isDeleted: true, deletedBy })
        .where(eq(expenseItemsTable.expenseId, id));

    // Soft delete the expense
    await db
        .update(expenseTable)
        .set({ isDeleted: true, deletedBy })
        .where(eq(expenseTable.id, id));

    return { id };
}
