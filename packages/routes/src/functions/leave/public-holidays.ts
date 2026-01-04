import { db } from "@gloo-work-portal/db";
import { publicHolidayTable, users } from "@gloo-work-portal/db/schemas";
import type { NewPublicHoliday } from "@gloo-work-portal/db/types";
import type {
    CreatePublicHolidaySchema,
    UpdatePublicHolidaySchema,
} from "@gloo-work-portal/validators/leave";
import { SQL, and, eq } from "drizzle-orm";

function parseYearFromDateString(dateString: string): number {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date format: ${dateString}`);
    }
    return date.getUTCFullYear();
}

export async function getPublicHolidays(year: number, country?: string) {
    const conditions: SQL<unknown>[] = [eq(publicHolidayTable.year, year)];

    if (country) {
        conditions.push(eq(publicHolidayTable.country, country));
    }

    const holidays = await db
        .select({
            id: publicHolidayTable.id,
            name: publicHolidayTable.name,
            date: publicHolidayTable.date,
            country: publicHolidayTable.country,
            year: publicHolidayTable.year,
            createdBy: {
                id: users.id,
                name: users.name,
            },
        })
        .from(publicHolidayTable)
        .innerJoin(users, eq(publicHolidayTable.createdBy, users.id))
        .where(and(...conditions))
        .orderBy(publicHolidayTable.date);

    return { holidays };
}

export async function createPublicHoliday(
    data: CreatePublicHolidaySchema & { createdBy: string }
) {
    const [existingHoliday] = await db
        .select({ id: publicHolidayTable.id })
        .from(publicHolidayTable)
        .where(
            and(
                eq(publicHolidayTable.date, data.date),
                eq(publicHolidayTable.country, data.country)
            )
        );

    if (existingHoliday) {
        throw new Error(
            `A public holiday already exists on ${data.date} for ${data.country}`
        );
    }

    const year = parseYearFromDateString(data.date);

    const [holiday] = await db
        .insert(publicHolidayTable)
        .values({
            name: data.name,
            date: data.date,
            country: data.country,
            year,
            createdBy: data.createdBy,
        } satisfies NewPublicHoliday)
        .returning({ id: publicHolidayTable.id });

    return holiday;
}

export async function updatePublicHoliday(
    data: UpdatePublicHolidaySchema & { id: string }
) {
    const [existing] = await db
        .select({ id: publicHolidayTable.id })
        .from(publicHolidayTable)
        .where(eq(publicHolidayTable.id, data.id));

    if (!existing) {
        throw new Error("Public holiday not found!");
    }

    const updateData: Partial<NewPublicHoliday> = {};

    if (data.name) updateData.name = data.name;
    if (data.date) {
        updateData.date = data.date;
        updateData.year = parseYearFromDateString(data.date);
    }
    if (data.country) updateData.country = data.country;

    await db
        .update(publicHolidayTable)
        .set(updateData)
        .where(eq(publicHolidayTable.id, data.id));

    return { id: data.id };
}

export async function deletePublicHoliday(id: string) {
    const [existing] = await db
        .select({ id: publicHolidayTable.id })
        .from(publicHolidayTable)
        .where(eq(publicHolidayTable.id, id));

    if (!existing) {
        throw new Error("Public holiday not found!");
    }

    await db.delete(publicHolidayTable).where(eq(publicHolidayTable.id, id));

    return { id };
}
