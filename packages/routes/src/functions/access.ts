import { db } from "@gloo-work-portal/db";
import { appAccessTable, users } from "@gloo-work-portal/db/schemas";
import type { NewAppAccess } from "@gloo-work-portal/db/types";
import type { CreateUserAccessSchema } from "@gloo-work-portal/validators/access";
import { eq } from "drizzle-orm";

export async function updateUserAccess(
    data: CreateUserAccessSchema & { userId: string }
) {
    const { items, userId } = data;

    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const accessData: NewAppAccess[] = [];

    for (const item of items) {
        accessData.push({
            accessType: item.role,
            app: item.app,
            userId,
        });
    }

    await db.transaction(async (tx) => {
        await tx
            .delete(appAccessTable)
            .where(eq(appAccessTable.userId, userId));

        await tx.insert(appAccessTable).values(accessData);
    });

    return userId;
}
