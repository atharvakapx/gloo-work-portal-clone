import { db } from "@gloo-work-portal/db";
import { appAccessTable, users } from "@gloo-work-portal/db/schemas";
import type { NewAppAccess } from "@gloo-work-portal/db/types";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import type { CreateAppAccessSchema } from "@gloo-work-portal/validators/app-access";
import { and, eq, inArray } from "drizzle-orm";

export async function updateUserAccess(
    data: CreateAppAccessSchema & { userId: string }
) {
    const { items, userId } = data;

    // Ensure user exists
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    // Fetch existing access for all apps
    const existingAccessList = await db
        .select({ app: appAccessTable.app, role: appAccessTable.accessType })
        .from(appAccessTable)
        .where(eq(appAccessTable.userId, userId));

    const existingMap = new Map(existingAccessList.map((a) => [a.app, a.role]));

    // Decide what to do for each item
    const toUpdate: { app: AppValue; newRole: AppAccessTypeValue }[] = [];
    const toInsert: NewAppAccess[] = [];
    const toRevoke: AppValue[] = [];

    for (const { app, access, role } of items) {
        if (!app) continue; // Skip phantom items with empty app

        const currentRole = existingMap.get(app as AppValue);

        if (access === false) {
            // Needs to be revoked
            if (currentRole) toRevoke.push(app as AppValue);
        } else {
            if (!role) throw new Error(`Role required for app ${app}`);

            if (!currentRole) {
                // Doesn't exist -> INSERT
                toInsert.push({
                    userId,
                    app: app as AppValue,
                    accessType: role as AppAccessTypeValue,
                });
            } else if (currentRole !== role) {
                // Role changed -> UPDATE
                toUpdate.push({
                    newRole: role as AppAccessTypeValue,
                    app: app as AppValue,
                });
            }
            // If same role → do nothing
        }
    }

    // Run
    await db.transaction(async (tx) => {
        // Bulk delete
        if (toRevoke.length > 0) {
            await tx
                .delete(appAccessTable)
                .where(
                    and(
                        eq(appAccessTable.userId, userId),
                        inArray(appAccessTable.app, toRevoke)
                    )
                );
        }

        // Bulk insert
        if (toInsert.length > 0) {
            await tx.insert(appAccessTable).values(toInsert);
        }

        // Batch update (still N UPDATEs but fewer)
        for (const { app, newRole } of toUpdate) {
            await tx
                .update(appAccessTable)
                .set({ accessType: newRole })
                .where(
                    and(
                        eq(appAccessTable.userId, userId),
                        eq(appAccessTable.app, app)
                    )
                );
        }
    });

    return userId;
}
