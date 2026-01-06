import { db } from "@gloo-work-portal/db";
import { leaveSettingsTable, users } from "@gloo-work-portal/db/schemas";
import type { NewLeaveSettings } from "@gloo-work-portal/db/types";
import type { SetConcurrentLeaveLimitSchema } from "@gloo-work-portal/validators/leave";
import { eq } from "drizzle-orm";

export async function getLeaveSettings() {
    const [settings] = await db
        .select({
            id: leaveSettingsTable.id,
            maxConcurrentLeaves: leaveSettingsTable.maxConcurrentLeaves,
            updatedBy: {
                id: users.id,
                name: users.name,
            },
        })
        .from(leaveSettingsTable)
        .innerJoin(users, eq(leaveSettingsTable.updatedBy, users.id))
        .limit(1);

    if (!settings) {
        return null;
    }

    return settings;
}

export async function updateLeaveSettings(
    data: SetConcurrentLeaveLimitSchema & { updatedBy: string }
) {
    const [existing] = await db
        .select({ id: leaveSettingsTable.id })
        .from(leaveSettingsTable)
        .limit(1);

    if (existing) {
        await db
            .update(leaveSettingsTable)
            .set({
                maxConcurrentLeaves: data.maxConcurrentLeaves,
                updatedBy: data.updatedBy,
            })
            .where(eq(leaveSettingsTable.id, existing.id));

        return { id: existing.id };
    }

    const [newSettings] = await db
        .insert(leaveSettingsTable)
        .values({
            maxConcurrentLeaves: data.maxConcurrentLeaves,
            updatedBy: data.updatedBy,
        } satisfies NewLeaveSettings)
        .returning({ id: leaveSettingsTable.id });

    return newSettings;
}
