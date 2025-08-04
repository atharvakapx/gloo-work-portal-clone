import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import { sql } from "drizzle-orm";

export async function searchUsersByName(query: string, userId: string) {
    const trimmedQuery = query.trim().toLowerCase();
    if (!trimmedQuery) return [];

    const userRecords = await db
        .select({
            id: users.id,
            name: users.name,
        })
        .from(users)
        .where(
            sql`LOWER(${users.name}) LIKE ${"%" + trimmedQuery + "%"} AND ${users.isDeleted} = false AND ${users.id} != ${userId}`
        )
        .limit(6);

    return userRecords;
}
