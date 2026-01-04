import { db } from "@gloo-work-portal/db";
import { blockOutDateTable, users } from "@gloo-work-portal/db/schemas";
import type { NewBlockOutDate } from "@gloo-work-portal/db/types";
import type {
    CreateBlockOutDateSchema,
    UpdateBlockOutDateSchema,
} from "@gloo-work-portal/validators/leave";
import { SQL, and, between, eq, or } from "drizzle-orm";

export async function getBlockOutDates(year?: number) {
    const conditions: SQL<unknown>[] = [];

    if (year) {
        const startOfYear = `${year}-01-01`;
        const endOfYear = `${year}-12-31`;
        conditions.push(
            or(
                between(blockOutDateTable.startDate, startOfYear, endOfYear),
                between(blockOutDateTable.endDate, startOfYear, endOfYear)
            ) as SQL<unknown>
        );
    }

    const blockOutDates = await db
        .select({
            id: blockOutDateTable.id,
            startDate: blockOutDateTable.startDate,
            endDate: blockOutDateTable.endDate,
            reason: blockOutDateTable.reason,
            appliesToAll: blockOutDateTable.appliesToAll,
            createdBy: {
                id: users.id,
                name: users.name,
            },
        })
        .from(blockOutDateTable)
        .innerJoin(users, eq(blockOutDateTable.createdBy, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(blockOutDateTable.startDate);

    return { blockOutDates };
}

export async function createBlockOutDate(
    data: CreateBlockOutDateSchema & { createdBy: string }
) {
    const [blockOutDate] = await db
        .insert(blockOutDateTable)
        .values({
            startDate: data.startDate,
            endDate: data.endDate,
            reason: data.reason,
            appliesToAll: data.appliesToAll ?? true,
            createdBy: data.createdBy,
        } satisfies NewBlockOutDate)
        .returning({ id: blockOutDateTable.id });

    return blockOutDate;
}

export async function updateBlockOutDate(
    data: UpdateBlockOutDateSchema & { id: string }
) {
    const [existing] = await db
        .select({ id: blockOutDateTable.id })
        .from(blockOutDateTable)
        .where(eq(blockOutDateTable.id, data.id));

    if (!existing) {
        throw new Error("Block out date not found!");
    }

    const updateData: Partial<NewBlockOutDate> = {};

    if (data.startDate) updateData.startDate = data.startDate;
    if (data.endDate) updateData.endDate = data.endDate;
    if (data.reason) updateData.reason = data.reason;
    if (data.appliesToAll !== undefined)
        updateData.appliesToAll = data.appliesToAll;

    await db
        .update(blockOutDateTable)
        .set(updateData)
        .where(eq(blockOutDateTable.id, data.id));

    return { id: data.id };
}

export async function deleteBlockOutDate(id: string) {
    const [existing] = await db
        .select({ id: blockOutDateTable.id })
        .from(blockOutDateTable)
        .where(eq(blockOutDateTable.id, id));

    if (!existing) {
        throw new Error("Block out date not found!");
    }

    await db.delete(blockOutDateTable).where(eq(blockOutDateTable.id, id));

    return { id };
}
