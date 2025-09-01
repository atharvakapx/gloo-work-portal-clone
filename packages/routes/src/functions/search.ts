import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import { and, eq, ne, sql } from "drizzle-orm";

export async function searchUsersByName(query: string, userId: string) {
    const trimmedQuery = query.trim();

    // If query is empty, return any 6 users
    if (!trimmedQuery) {
        return await db
            .select({
                id: users.id,
                name: users.name,
            })
            .from(users)
            .where(eq(users.isDeleted, false))
            .orderBy(users.createdAt)
            .limit(6);
    }

    const tsQuery = trimmedQuery.toLowerCase() + ":*";

    const userRecords = await db
        .select({
            id: users.id,
            name: users.name,
        })
        .from(users)
        .where(
            and(
                sql`
                to_tsvector('english', ${users.name}) 
                @@ to_tsquery('english', ${tsQuery})
                OR ${users.name} ILIKE ${"%" + trimmedQuery + "%"}
              `,
                eq(users.isDeleted, false),
                ne(users.id, userId)
            )
        )
        .limit(6);

    return userRecords;
}
