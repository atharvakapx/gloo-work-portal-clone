import { db } from "@gloo-work-portal/db";
import { publicHolidayTable, users } from "@gloo-work-portal/db/schemas";
import type { NewPublicHoliday } from "@gloo-work-portal/db/types";
import { SUPPORTED_COUNTRIES } from "@gloo-work-portal/constants/db";
import type {
    CreatePublicHolidaySchema,
    UpdatePublicHolidaySchema,
} from "@gloo-work-portal/validators/leave";
import { SQL, and, eq, inArray } from "drizzle-orm";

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

export async function createPublicHolidaysForAllRegions(data: {
    name: string;
    date: string;
    createdBy: string;
}) {
    const countryCodes = Object.keys(SUPPORTED_COUNTRIES);

    const existingHolidays = await db
        .select({
            country: publicHolidayTable.country,
        })
        .from(publicHolidayTable)
        .where(
            and(
                eq(publicHolidayTable.date, data.date),
                inArray(publicHolidayTable.country, countryCodes)
            )
        );

    const existingCountries = new Set(existingHolidays.map((h) => h.country));
    const countriesToCreate = countryCodes.filter(
        (code) => !existingCountries.has(code)
    );

    if (countriesToCreate.length === 0) {
        throw new Error(
            `A public holiday already exists on ${data.date} for all countries`
        );
    }

    const year = parseYearFromDateString(data.date);

    const valuesToInsert: NewPublicHoliday[] = countriesToCreate.map(
        (country) => ({
            name: data.name,
            date: data.date,
            country,
            year,
            createdBy: data.createdBy,
        })
    );

    const holidays = await db
        .insert(publicHolidayTable)
        .values(valuesToInsert)
        .returning({ id: publicHolidayTable.id });

    const skippedCount = countryCodes.length - countriesToCreate.length;

    return {
        createdIds: holidays.map((h) => h.id),
        createdCount: holidays.length,
        skippedCount,
    };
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

export async function carryForwardPublicHolidays(
    fromYear: number,
    toYear: number,
    systemUserId: string
) {
    const { holidays } = await getPublicHolidays(fromYear);

    if (holidays.length === 0) {
        return { created: 0, skipped: 0, total: 0 };
    }

    // Bulk fetch: all existing holidays in the target year
    const existingInToYear = await db
        .select({
            date: publicHolidayTable.date,
            country: publicHolidayTable.country,
        })
        .from(publicHolidayTable)
        .where(eq(publicHolidayTable.year, toYear));

    const existingSet = new Set(
        existingInToYear.map((h) => `${h.date}::${h.country}`)
    );

    // Map source holidays to new year dates and filter out existing ones
    const valuesToInsert: NewPublicHoliday[] = [];
    let invalidSkipped = 0;

    for (const holiday of holidays) {
        // holiday.date is a YYYY-MM-DD string from the DB — use string
        // slicing to avoid any Date object timezone issues
        const monthDay = holiday.date.slice(5); // "MM-DD"
        const newDateStr = `${toYear}-${monthDay}`;

        // Skip invalid dates (e.g., Feb 29 carried to a non-leap year)
        const parsed = new Date(`${newDateStr}T00:00:00Z`);
        if (
            Number.isNaN(parsed.getTime()) ||
            parsed.toISOString().slice(0, 10) !== newDateStr
        ) {
            invalidSkipped++;
            continue;
        }

        if (existingSet.has(`${newDateStr}::${holiday.country}`)) {
            continue;
        }

        valuesToInsert.push({
            name: holiday.name,
            date: newDateStr,
            country: holiday.country,
            year: toYear,
            createdBy: systemUserId,
        });
    }

    if (valuesToInsert.length > 0) {
        await db
            .insert(publicHolidayTable)
            .values(valuesToInsert)
            .onConflictDoNothing();
    }

    const created = valuesToInsert.length;
    const skipped = holidays.length - created - invalidSkipped;

    return { created, skipped, total: holidays.length };
}
