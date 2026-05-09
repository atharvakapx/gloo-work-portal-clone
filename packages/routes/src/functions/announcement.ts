import { db } from "@gloo-work-portal/db";
import {
    announcementRecipientTable,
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
    count,
    desc,
    eq,
    ilike,
    isNotNull,
    isNull,
    or,
    sql,
    type SQL,
} from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

export class AnnouncementNotFoundError extends Error {
    constructor(message = "Announcement not found!") {
        super(message);
        this.name = "AnnouncementNotFoundError";
    }
}

export class NotAnAnnouncementRecipientError extends Error {
    constructor(message = "You don't have access to this announcement.") {
        super(message);
        this.name = "NotAnAnnouncementRecipientError";
    }
}

export class NotAnnouncementOwnerError extends Error {
    constructor(
        message = "Only the creator can edit or delete this announcement."
    ) {
        super(message);
        this.name = "NotAnnouncementOwnerError";
    }
}

function canManageAnnouncement(
    createdBy: string,
    actorId: string,
    actorIsSuperAdmin: boolean
) {
    return actorIsSuperAdmin || createdBy === actorId;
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

// Master admins (USER_TYPES.ADMIN) bypass app-access checks and are always
// recipients. Other users must have an explicit ANNOUNCEMENTS app-access row.
// The creator is excluded — they can't acknowledge their own announcement.
//
// `dbClient` accepts either the top-level db or a transaction handle so callers
// can resolve recipients inside the same transaction that writes them, closing
// the race against concurrent access grants.
type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

async function resolveEligibleRecipientIds(
    createdBy: string,
    dbClient: DbOrTx = db
): Promise<string[]> {
    const rows = await dbClient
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
                sql`${users.id} <> ${createdBy}`,
                or(
                    eq(users.type, USER_TYPES.ADMIN),
                    isNotNull(appAccessTable.userId)
                )
            )
        );

    return rows.map((r) => r.id);
}

export async function getAnnouncementsList(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { search, sort } = params;

    // Visible if the user is a recipient OR the creator (so admins see their
    // own posts, even though creators don't have a recipient row).
    let where: SQL<unknown> | undefined = and(
        eq(announcementTable.isDeleted, false),
        or(
            eq(announcementRecipientTable.userId, userId),
            eq(announcementTable.createdBy, userId)
        )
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
            ackedAt: announcementRecipientTable.ackedAt,
        })
        .from(announcementTable)
        .leftJoin(
            announcementRecipientTable,
            and(
                eq(
                    announcementRecipientTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementRecipientTable.userId, userId)
            )
        )
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .where(where)
        .orderBy(orderBy)
        .limit(params.limit)
        .offset(params.offset);

    // Same join shape as the rows query so the count matches what's visible.
    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: count(announcementTable.id) })
        .from(announcementTable)
        .leftJoin(
            announcementRecipientTable,
            and(
                eq(
                    announcementRecipientTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementRecipientTable.userId, userId)
            )
        )
        .where(where);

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
        .innerJoin(
            announcementRecipientTable,
            and(
                eq(
                    announcementRecipientTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementRecipientTable.userId, userId)
            )
        )
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .where(
            and(
                eq(announcementTable.isDeleted, false),
                isNull(announcementRecipientTable.ackedAt)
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
            ackedAt: announcementRecipientTable.ackedAt,
            recipientUserId: announcementRecipientTable.userId,
            isCreator: sql<boolean>`${announcementTable.createdBy} = ${userId}`,
        })
        .from(announcementTable)
        .innerJoin(users, eq(announcementTable.createdBy, users.id))
        .leftJoin(
            announcementRecipientTable,
            and(
                eq(
                    announcementRecipientTable.announcementId,
                    announcementTable.id
                ),
                eq(announcementRecipientTable.userId, userId)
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

    // Only creators (admins viewing their own posts) and recipients should be
    // able to view a given announcement. Anyone else gets a 404 from the route.
    if (!row.isCreator && !row.recipientUserId) {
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
            row.isCreator || row.ackedAt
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

    // Skip soft-deleted users so they don't sit in "Pending" forever after
    // an offboard.
    const recipientRows = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
            ackedAt: announcementRecipientTable.ackedAt,
        })
        .from(announcementRecipientTable)
        .innerJoin(users, eq(users.id, announcementRecipientTable.userId))
        .where(
            and(
                eq(announcementRecipientTable.announcementId, id),
                eq(users.isDeleted, false)
            )
        );

    const acked = recipientRows
        .filter((r) => r.ackedAt)
        .map((r) => ({
            user: { id: r.id, name: r.name, email: r.email },
            ackedAt:
                r.ackedAt instanceof Date ? r.ackedAt.toISOString() : r.ackedAt,
        }));

    const pending = recipientRows
        .filter((r) => !r.ackedAt)
        .map((r) => ({
            user: { id: r.id, name: r.name, email: r.email },
            ackedAt: null,
        }));

    return {
        ...announcement,
        acknowledgements: {
            acked,
            pending,
            totalActive: recipientRows.length,
        },
    };
}

export async function createAnnouncement(
    data: CreateAnnouncementSchema & { createdBy: string }
) {
    const { announcement, recipientIds } = await db.transaction(async (trx) => {
        const [created] = await trx
            .insert(announcementTable)
            .values({
                title: data.title,
                content: data.content,
                createdBy: data.createdBy,
            })
            .returning({ id: announcementTable.id });

        // Resolve eligibility inside the transaction so a concurrent
        // access grant committed before this read is included.
        const ids = await resolveEligibleRecipientIds(data.createdBy, trx);

        if (ids.length > 0) {
            await trx.insert(announcementRecipientTable).values(
                ids.map((userId) => ({
                    announcementId: created.id,
                    userId,
                    ackedAt: null,
                }))
            );
        }

        return { announcement: created, recipientIds: ids };
    });

    await fanOutAnnouncementNotification({
        announcementId: announcement.id,
        title: data.title,
        createdBy: data.createdBy,
        recipientIds,
        notificationType:
            NOTIFICATION_TYPES.ANNOUNCEMENTS.ANNOUNCEMENT_PUBLISHED,
        bodyText: "A new announcement has been posted",
    });

    return announcement;
}

export async function updateAnnouncement(
    data: UpdateAnnouncementSchema & {
        id: string;
        updatedBy: string;
        updatedByIsSuperAdmin: boolean;
    }
) {
    const [existing] = await db
        .select({
            id: announcementTable.id,
            title: announcementTable.title,
            createdBy: announcementTable.createdBy,
        })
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

    if (
        !canManageAnnouncement(
            existing.createdBy,
            data.updatedBy,
            data.updatedByIsSuperAdmin
        )
    ) {
        throw new NotAnnouncementOwnerError();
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

    const refreshedRecipientIds = await db.transaction(async (trx) => {
        if (Object.keys(updatePayload).length > 0) {
            await trx
                .update(announcementTable)
                .set(updatePayload)
                .where(eq(announcementTable.id, data.id));
        }

        if (!data.requireReAck) {
            return [];
        }

        await trx
            .delete(announcementRecipientTable)
            .where(eq(announcementRecipientTable.announcementId, data.id));

        // Resolve eligibility inside the transaction so the refreshed audience
        // includes any access grants committed before this read.
        const ids = await resolveEligibleRecipientIds(data.updatedBy, trx);

        if (ids.length > 0) {
            await trx.insert(announcementRecipientTable).values(
                ids.map((userId) => ({
                    announcementId: data.id,
                    userId,
                    ackedAt: null,
                }))
            );
        }

        return ids;
    });

    if (data.requireReAck) {
        await fanOutAnnouncementNotification({
            announcementId: data.id,
            title: updatePayload.title ?? existing.title,
            createdBy: data.updatedBy,
            recipientIds: refreshedRecipientIds,
            notificationType:
                NOTIFICATION_TYPES.ANNOUNCEMENTS.ANNOUNCEMENT_UPDATED,
            bodyText:
                "An announcement was updated and needs your acknowledgement",
        });
    }

    return { id: data.id };
}

export async function deleteAnnouncement(
    id: string,
    deletedBy: string,
    deletedByIsSuperAdmin: boolean
) {
    const [existing] = await db
        .select({
            id: announcementTable.id,
            createdBy: announcementTable.createdBy,
        })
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

    if (
        !canManageAnnouncement(
            existing.createdBy,
            deletedBy,
            deletedByIsSuperAdmin
        )
    ) {
        throw new NotAnnouncementOwnerError();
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
        .select({ id: announcementTable.id })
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

    const ackedAt = new Date();

    const [updated] = await db
        .update(announcementRecipientTable)
        .set({ ackedAt })
        .where(
            and(
                eq(announcementRecipientTable.announcementId, announcementId),
                eq(announcementRecipientTable.userId, userId),
                isNull(announcementRecipientTable.ackedAt)
            )
        )
        .returning({ ackedAt: announcementRecipientTable.ackedAt });

    if (updated?.ackedAt) {
        return { ackedAt: updated.ackedAt.toISOString() };
    }

    // No row updated: either the user isn't a recipient, or they already
    // acked. Disambiguate by reading the row.
    const [recipient] = await db
        .select({ ackedAt: announcementRecipientTable.ackedAt })
        .from(announcementRecipientTable)
        .where(
            and(
                eq(announcementRecipientTable.announcementId, announcementId),
                eq(announcementRecipientTable.userId, userId)
            )
        );

    if (!recipient) {
        throw new NotAnAnnouncementRecipientError();
    }

    // Idempotent: already acked, return the prior timestamp.
    return {
        ackedAt:
            recipient.ackedAt instanceof Date
                ? recipient.ackedAt.toISOString()
                : (recipient.ackedAt ?? ackedAt.toISOString()),
    };
}

async function fanOutAnnouncementNotification({
    announcementId,
    title,
    createdBy,
    recipientIds,
    notificationType,
    bodyText,
}: {
    announcementId: string;
    title: string;
    createdBy: string;
    recipientIds: string[];
    notificationType: (typeof NOTIFICATION_TYPES.ANNOUNCEMENTS)[keyof typeof NOTIFICATION_TYPES.ANNOUNCEMENTS];
    bodyText: string;
}) {
    if (recipientIds.length === 0) {
        return;
    }

    const [, error] = await tryCatch(
        notificationService.sendToUsers(recipientIds, {
            type: notificationType,
            title,
            description: bodyText,
            link: `${API_ENV.WEBAPP_URL}/dashboard/announcements/${announcementId}`,
            triggeredByUserId: createdBy,
            priority: "high",
            channels: ["in_app"],
        })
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
