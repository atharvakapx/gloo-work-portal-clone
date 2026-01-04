import { NOTIFICATION_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { offInLieuTable, users } from "@gloo-work-portal/db/schemas";
import type { NewOffInLieu } from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import type { AddOffInLieuSchema } from "@gloo-work-portal/validators/leave";
import { and, eq } from "drizzle-orm";

export async function addOffInLieu(
    data: AddOffInLieuSchema & { grantedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const year = new Date(data.date).getFullYear();

    const [offInLieu] = await db
        .insert(offInLieuTable)
        .values({
            userId: data.userId,
            grantedBy: data.grantedBy,
            date: data.date,
            hours: data.hours.toFixed(2),
            reason: data.reason,
            isUsed: false,
            year,
        } satisfies NewOffInLieu)
        .returning({ id: offInLieuTable.id });

    const [granter] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, data.grantedBy));

    await notificationService.sendToUser(data.userId, {
        type: NOTIFICATION_TYPES.LEAVES.OFF_IN_LIEU_ADDED,
        title: "Off-in-Lieu Added",
        description: `${granter?.name || "An admin"} has added ${data.hours} hour(s) of off-in-lieu for you. Reason: ${data.reason}`,
        link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/applications`,
        priority: "low",
    });

    return offInLieu;
}

export async function getOffInLieu(userId: string, year: number) {
    const offInLieu = await db
        .select({
            id: offInLieuTable.id,
            userId: offInLieuTable.userId,
            grantedBy: {
                id: users.id,
                name: users.name,
            },
            date: offInLieuTable.date,
            hours: offInLieuTable.hours,
            reason: offInLieuTable.reason,
            isUsed: offInLieuTable.isUsed,
            usedInLeaveApplicationId: offInLieuTable.usedInLeaveApplicationId,
            year: offInLieuTable.year,
        })
        .from(offInLieuTable)
        .innerJoin(users, eq(offInLieuTable.grantedBy, users.id))
        .where(
            and(
                eq(offInLieuTable.userId, userId),
                eq(offInLieuTable.year, year)
            )
        )
        .orderBy(offInLieuTable.date);

    return { offInLieu };
}
