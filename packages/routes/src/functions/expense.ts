import { UPLOAD_STATUSES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    expenseItemsTable,
    expenseTable,
    uploadTable,
} from "@gloo-work-portal/db/schemas";
import type { NewExpenseItem } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import { getNextMonday } from "@gloo-work-portal/utils/date";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { count, eq, inArray } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

export async function getAllExpenses(paginationParams: ApiPaginationParams) {
    const [{ totalExpensesCount }] = await db
        .select({ totalExpensesCount: count(expenseTable.id) })
        .from(expenseTable);

    const expenses = await db
        .select()
        .from(expenseTable)
        .limit(paginationParams.limit)
        .offset(paginationParams.offset);

    return {
        expenses,
        ...getPaginationMetadata({
            paginationParams,
            totalItemsCount: totalExpensesCount,
        }),
    };
}

export async function getExpenseById(id: string) {
    const [expense] = await db
        .select()
        .from(expenseTable)
        .where(eq(expenseTable.id, id));

    if (!expense) {
        return null;
    }

    return expense;
}

export async function createExpense(
    data: CreateExpenseSchema & { submittedBy: string }
) {
    const totalAmount = data.items.reduce((acc, item) => acc + item.amount, 0);

    let paymentDate = data.paymentDate;

    if (!paymentDate) {
        paymentDate = getNextMonday(new Date());
    }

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

    return expense;
}
