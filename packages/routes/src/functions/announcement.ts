import { getTotalCount } from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    announcementReadReceiptTable,
    announcementTable,
    appAccessTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/notifications";
import type { ApiParams } from "@gloo-work-portal/types/api";
import { tryCatch } from "@gloo-work-portal/utils/general";
import type {
    CreateAnnouncementSchema,
    UpdateAnnouncementSchema,
} from "@gloo-work-portal/validators/announcement";
import {
    APPS,
    NOTIFICATION_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import * as Sentry from "@sentry/node";
import {
    and,
    asc,
    desc,
    eq,
    ilike,
    isNotNull,
    isNull,
    ne,
    or,
    type SQL,
} from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

export class AnnouncementNotFoundError extends Error {
    constructor(message = "Announcement not found!") {
        super(message);
        this.name = "AnnouncementNotFoundError";
    }
}

function getAnnouncementSelect() {
    return {
        id: announcementTable.id,
        title: announcementTable.title,
        content: announcementTable.content,
        createdAt: announcementTable.createdAt,
        updatedAt: announcementTable.updatedAt,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function getAnnouncementsList(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { search, sort } = params;

    let where: SQL<unknown> | undefined = eq(
        announcementTable.isDeleted,
        false
    );

    if (search?.value) {
        where = and(
            where,
            ilike(announcementTable.title, `%${search.value}%`)
        ) as SQL<unknown>;
    }

    const orderByColumn =
        sort?.by === "title"
            ? announcementTable.title
            : announcementTable.createdAt;
    const orderBy =
        sort?.value === "asc" ? asc(orderByColumn) : desc(orderByColumn);

    const rows = await db
        .select({
            ...getAnnouncementSelect(),
            ackedAt: announcementReadReceiptTable.ackedAt,
        })
        .from(announcementTable)
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .leftJoin(
            announcementReadReceiptTable,
            and(
                eq(
                    announcementReadReceiptTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementReadReceiptTable.userId, userId)
            )
        )
        .where(where)
        .orderBy(orderBy)
        .limit(params.limit)
        .offset(params.offset);

    const totalItemsCount = await getTotalCount({
        table: announcementTable,
        where,
    });

    const items = rows.map((row) => ({
        id: row.id,
        title: row.title,
        content: row.content,
        createdBy: row.createdBy,
        createdAt:
            row.createdAt instanceof Date
                ? row.createdAt.toISOString()
                : row.createdAt,
        updatedAt:
            row.updatedAt instanceof Date
                ? row.updatedAt.toISOString()
                : row.updatedAt,
        myAckStatus:
            row.createdBy.id === userId || row.ackedAt
                ? ("acked" as const)
                : ("unread" as const),
        ackedAt:
            row.ackedAt instanceof Date
                ? row.ackedAt.toISOString()
                : row.ackedAt,
    }));

    return {
        items,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getUnreadAnnouncementsForUser(userId: string) {
    const rows = await db
        .select(getAnnouncementSelect())
        .from(announcementTable)
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .leftJoin(
            announcementReadReceiptTable,
            and(
                eq(
                    announcementReadReceiptTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementReadReceiptTable.userId, userId)
            )
        )
        .where(
            and(
                eq(announcementTable.isDeleted, false),
                ne(announcementTable.createdBy, userId),
                isNull(announcementReadReceiptTable.userId)
            )
        )
        .orderBy(asc(announcementTable.createdAt));

    return rows.map((row) => ({
        ...row,
        createdAt:
            row.createdAt instanceof Date
                ? row.createdAt.toISOString()
                : row.createdAt,
        updatedAt:
            row.updatedAt instanceof Date
                ? row.updatedAt.toISOString()
                : row.updatedAt,
    }));
}

export async function getAnnouncementById({
    id,
    userId,
    includeAcknowledgements,
}: {
    id: string;
    userId: string;
    includeAcknowledgements: boolean;
}) {
    const [row] = await db
        .select({
            ...getAnnouncementSelect(),
            ackedAt: announcementReadReceiptTable.ackedAt,
        })
        .from(announcementTable)
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .leftJoin(
            announcementReadReceiptTable,
            and(
                eq(
                    announcementReadReceiptTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementReadReceiptTable.userId, userId)
            )
        )
        .where(
            and(
                eq(announcementTable.id, id),
                eq(announcementTable.isDeleted, false)
            )
        );

    if (!row) {
        return undefined;
    }

    const announcement = {
        id: row.id,
        title: row.title,
        content: row.content,
        createdBy: row.createdBy,
        createdAt:
            row.createdAt instanceof Date
                ? row.createdAt.toISOString()
                : row.createdAt,
        updatedAt:
            row.updatedAt instanceof Date
                ? row.updatedAt.toISOString()
                : row.updatedAt,
        myAckStatus:
            row.createdBy.id === userId || row.ackedAt
                ? ("acked" as const)
                : ("unread" as const),
        ackedAt:
            row.ackedAt instanceof Date
                ? row.ackedAt.toISOString()
                : row.ackedAt,
    };

    if (!includeAcknowledgements) {
        return announcement;
    }

    const activeUsers = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
        })
        .from(users)
        .where(and(eq(users.isDeleted, false), ne(users.id, row.createdBy.id)));

    const receipts = await db
        .select({
            userId: announcementReadReceiptTable.userId,
            ackedAt: announcementReadReceiptTable.ackedAt,
        })
        .from(announcementReadReceiptTable)
        .where(eq(announcementReadReceiptTable.announcementId, id));

    const ackedMap = new Map(
        receipts.map((r) => [
            r.userId,
            r.ackedAt instanceof Date ? r.ackedAt.toISOString() : r.ackedAt,
        ])
    );

    const acked = activeUsers
        .filter((u) => ackedMap.has(u.id))
        .map((u) => ({
            user: { id: u.id, name: u.name, email: u.email },
            ackedAt: ackedMap.get(u.id) ?? null,
        }));

    const pending = activeUsers
        .filter((u) => !ackedMap.has(u.id))
        .map((u) => ({
            user: { id: u.id, name: u.name, email: u.email },
            ackedAt: null,
        }));

    return {
        ...announcement,
        acknowledgements: {
            acked,
            pending,
            totalActive: activeUsers.length,
        },
    };
}

export async function createAnnouncement(
    data: CreateAnnouncementSchema & { createdBy: string }
) {
    const [announcement] = await db
        .insert(announcementTable)
        .values({
            title: data.title,
            content: data.content,
            createdBy: data.createdBy,
        })
        .returning({ id: announcementTable.id });

    await fanOutAnnouncementNotification({
        announcementId: announcement.id,
        title: data.title,
        createdBy: data.createdBy,
        notificationType:
            NOTIFICATION_TYPES.ANNOUNCEMENTS.ANNOUNCEMENT_PUBLISHED,
        bodyText: "A new announcement has been posted",
    });

    return announcement;
}

export async function updateAnnouncement(
    data: UpdateAnnouncementSchema & { id: string; updatedBy: string }
) {
    const [existing] = await db
        .select({ id: announcementTable.id, title: announcementTable.title })
        .from(announcementTable)
        .where(
            and(
                eq(announcementTable.id, data.id),
                eq(announcementTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new AnnouncementNotFoundError();
    }

    const updatePayload: {
        title?: string;
        content?: string;
        updatedAt?: Date;
    } = {};
    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.content !== undefined) updatePayload.content = data.content;

    // requireReAck must always bump updatedAt so the UI sees the new state
    // even if no editable field changed.
    if (data.requireReAck) {
        updatePayload.updatedAt = new Date();
    }

    await db.transaction(async (trx) => {
        if (Object.keys(updatePayload).length > 0) {
            await trx
                .update(announcementTable)
                .set(updatePayload)
                .where(eq(announcementTable.id, data.id));
        }

        if (data.requireReAck) {
            await trx
                .delete(announcementReadReceiptTable)
                .where(
                    eq(announcementReadReceiptTable.announcementId, data.id)
                );
        }
    });

    if (data.requireReAck) {
        await fanOutAnnouncementNotification({
            announcementId: data.id,
            title: updatePayload.title ?? existing.title,
            createdBy: data.updatedBy,
            notificationType:
                NOTIFICATION_TYPES.ANNOUNCEMENTS.ANNOUNCEMENT_UPDATED,
            bodyText:
                "An announcement was updated and needs your acknowledgement",
        });
    }

    return { id: data.id };
}

export async function deleteAnnouncement(id: string, deletedBy: string) {
    const [existing] = await db
        .select({ id: announcementTable.id })
        .from(announcementTable)
        .where(
            and(
                eq(announcementTable.id, id),
                eq(announcementTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new AnnouncementNotFoundError();
    }

    await db
        .update(announcementTable)
        .set({
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy,
        })
        .where(eq(announcementTable.id, id));

    return { id };
}

export async function acknowledgeAnnouncement({
    announcementId,
    userId,
}: {
    announcementId: string;
    userId: string;
}) {
    const [existing] = await db
        .select({
            id: announcementTable.id,
            createdBy: announcementTable.createdBy,
        })
        .from(announcementTable)
        .where(
            and(
                eq(announcementTable.id, announcementId),
                eq(announcementTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new AnnouncementNotFoundError();
    }

    if (existing.createdBy === userId) {
        throw new Error("Creators cannot acknowledge their own announcement.");
    }

    const ackedAt = new Date();

    await db
        .insert(announcementReadReceiptTable)
        .values({
            announcementId,
            userId,
            ackedAt,
        })
        .onConflictDoUpdate({
            target: [
                announcementReadReceiptTable.announcementId,
                announcementReadReceiptTable.userId,
            ],
            set: { ackedAt },
        });

    return { ackedAt: ackedAt.toISOString() };
}

async function fanOutAnnouncementNotification({
    announcementId,
    title,
    createdBy,
    notificationType,
    bodyText,
}: {
    announcementId: string;
    title: string;
    createdBy: string;
    notificationType: (typeof NOTIFICATION_TYPES.ANNOUNCEMENTS)[keyof typeof NOTIFICATION_TYPES.ANNOUNCEMENTS];
    bodyText: string;
}) {
    const [, error] = await tryCatch(
        (async () => {
            // Recipients = active users who can see Announcements:
            //   - master admins (user.type === ADMIN bypass app access), OR
            //   - users with an `appAccessTable` row for ANNOUNCEMENTS
            // Excludes the creator and soft-deleted users (e.g. external
            // vendors with no announcements access).
            const recipients = await db
                .selectDistinct({ id: users.id })
                .from(users)
                .leftJoin(
                    appAccessTable,
                    and(
                        eq(appAccessTable.userId, users.id),
                        eq(appAccessTable.app, APPS.ANNOUNCEMENTS)
                    )
                )
                .where(
                    and(
                        eq(users.isDeleted, false),
                        ne(users.id, createdBy),
                        or(
                            eq(users.type, USER_TYPES.ADMIN),
                            isNotNull(appAccessTable.userId)
                        )
                    )
                );

            const recipientIds = recipients.map((r) => r.id);

            if (recipientIds.length === 0) {
                return;
            }

            await notificationService.sendToUsers(recipientIds, {
                type: notificationType,
                title,
                description: bodyText,
                link: `${API_ENV.WEBAPP_URL}/dashboard/announcements/${announcementId}`,
                triggeredByUserId: createdBy,
                priority: "high",
                channels: ["in_app"],
            });
        })()
    );

    if (error) {
        // Notification failure must not break the announcement.
        Sentry.captureException(error, {
            tags: {
                feature: "announcements",
                operation: "fan_out_notification",
            },
            extra: { announcementId, notificationType, createdBy },
        });
    }
}
