import { db } from "@gloo-work-portal/db";
import { uploadTable, users } from "@gloo-work-portal/db/schemas";
import { storage } from "@gloo-work-portal/services/storage";
import { eq, sql } from "drizzle-orm";

export async function searchUsersByName(query: string, userId: string) {
    const trimmedQuery = query.trim().toLowerCase();
    if (!trimmedQuery) return [];

    const userRecords = await db
        .select({
            id: users.id,
            name: users.name,
            image: {
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            },
        })
        .from(users)
        .leftJoin(uploadTable, eq(uploadTable.id, users.imageId))
        .where(
            sql`LOWER(${users.name}) LIKE ${"%" + trimmedQuery + "%"} AND ${users.isDeleted} = false AND ${users.id} != ${userId}`
        )
        .limit(6);

    const usersWithImageUrl = await Promise.all(
        userRecords.map(async (user) => {
            let imageUrl: string | null = null;

            if (user.image?.key) {
                imageUrl = await storage.getFileUrl({
                    key: user.image.key,
                    isPublic: user.image.isPublic,
                });
            }

            return {
                id: user.id,
                name: user.name,
                imageUrl,
            };
        })
    );

    return usersWithImageUrl;
}
