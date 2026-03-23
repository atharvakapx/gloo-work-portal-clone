import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    APPS,
    APP_ACCESS_TYPES,
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
    NOTIFICATION_TYPES,
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
    UPLOAD_STATUSES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    leaveApplicationTable,
    leaveBalanceAdjustmentTable,
    leaveBalanceTable,
    leaveDocumentTable,
    publicHolidayTable,
    timeEntryTable,
    uploadTable,
    userManagerTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewLeaveApplication,
    NewLeaveDocument,
    NewTimeEntry,
} from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    LeaveApplicationStatusValue,
    LeaveTypeValue,
} from "@gloo-work-portal/types/db";
import type {
    CreateLeaveApplicationSchema,
    UpdateLeaveApplicationSchema,
} from "@gloo-work-portal/validators/leave";
import { SQL, and, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../../utils/pagination";
import {
    calculateLeaveDays,
    checkBlockOutDates,
    checkConcurrentLeaveLimit,
} from "./calculations";
import { getLeaveApplicationSelect, isWeekend } from "./utils";

const TIME_FORMAT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseTimeToMinutes(time: string): number {
    if (!TIME_FORMAT_REGEX.test(time)) {
        throw new Error(`Invalid time format: ${time}. Expected HH:MM format.`);
    }
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function calculateTimeOffHours(startTime: string, endTime: string): number {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    if (endMinutes <= startMinutes) {
        throw new Error(
            "End time must be after start time for Time Off requests."
        );
    }

    return (endMinutes - startMinutes) / 60;
}

const QUOTA_LEAVE_TYPE_CONFIG: Record<
    string,
    {
        quotaColumn:
            | "annualQuota"
            | "medicalQuota"
            | "childcareQuota"
            | "compassionateQuota"
            | "offInLieuQuota";
        label: string;
    }
> = {
    [LEAVE_TYPES.ANNUAL]: { quotaColumn: "annualQuota", label: "Annual Leave" },
    [LEAVE_TYPES.MEDICAL]: {
        quotaColumn: "medicalQuota",
        label: "Medical Leave",
    },
    [LEAVE_TYPES.CHILDCARE]: {
        quotaColumn: "childcareQuota",
        label: "Childcare Leave",
    },
    [LEAVE_TYPES.COMPASSIONATE]: {
        quotaColumn: "compassionateQuota",
        label: "Compassionate Leave",
    },
    [LEAVE_TYPES.OFF_IN_LIEU]: {
        quotaColumn: "offInLieuQuota",
        label: "Off-in-Lieu",
    },
};

const QUOTA_LEAVE_TYPES = [
    LEAVE_TYPES.ANNUAL,
    LEAVE_TYPES.MEDICAL,
    LEAVE_TYPES.CHILDCARE,
    LEAVE_TYPES.COMPASSIONATE,
    LEAVE_TYPES.OFF_IN_LIEU,
] as const;

async function validateLeaveQuota(
    userId: string,
    year: number,
    leaveType: string,
    requestedDays: number,
    excludeApplicationId?: string
) {
    const config = QUOTA_LEAVE_TYPE_CONFIG[leaveType];
    if (!config) return;

    const [balanceRecord] = await db
        .select({
            id: leaveBalanceTable.id,
            quota: leaveBalanceTable[config.quotaColumn],
        })
        .from(leaveBalanceTable)
        .where(
            and(
                eq(leaveBalanceTable.userId, userId),
                eq(leaveBalanceTable.year, year)
            )
        );

    const baseQuota = Number(balanceRecord?.quota ?? 0);

    // Sum adjustments for this leave type
    let adjustmentTotal = 0;
    if (balanceRecord?.id) {
        const adjustments = await db
            .select({
                adjustmentType: leaveBalanceAdjustmentTable.adjustmentType,
                days: leaveBalanceAdjustmentTable.days,
            })
            .from(leaveBalanceAdjustmentTable)
            .where(
                and(
                    eq(
                        leaveBalanceAdjustmentTable.leaveBalanceId,
                        balanceRecord.id
                    ),
                    eq(
                        leaveBalanceAdjustmentTable.leaveType,
                        leaveType as LeaveTypeValue
                    )
                )
            );

        adjustmentTotal = adjustments.reduce((acc, a) => {
            const days = Number(a.days);
            return a.adjustmentType === "add" ? acc + days : acc - days;
        }, 0);
    }

    const totalQuota = baseQuota + adjustmentTotal;

    const [approvedResult] = await db
        .select({
            total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                eq(leaveApplicationTable.userId, userId),
                eq(leaveApplicationTable.year, year),
                eq(
                    leaveApplicationTable.leaveType,
                    leaveType as LeaveTypeValue
                ),
                eq(
                    leaveApplicationTable.status,
                    LEAVE_APPLICATION_STATUS.APPROVED
                )
            )
        );

    const totalApprovedDays = Number(approvedResult?.total ?? 0);

    const pendingConditions = [
        eq(leaveApplicationTable.userId, userId),
        eq(leaveApplicationTable.year, year),
        eq(leaveApplicationTable.leaveType, leaveType as LeaveTypeValue),
        eq(leaveApplicationTable.status, LEAVE_APPLICATION_STATUS.PENDING),
    ];

    if (excludeApplicationId) {
        pendingConditions.push(
            sql`${leaveApplicationTable.id} != ${excludeApplicationId}`
        );
    }

    const [pendingResult] = await db
        .select({
            total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
        })
        .from(leaveApplicationTable)
        .where(and(...pendingConditions));

    const totalPendingDays = Number(pendingResult?.total ?? 0);

    const available = totalQuota - totalApprovedDays - totalPendingDays;

    if (requestedDays > available) {
        throw new Error(
            `Insufficient ${config.label} balance. Available: ${available.toFixed(2)} day(s), Requested: ${requestedDays.toFixed(2)} day(s)`
        );
    }
}

export async function createLeaveApplication(
    data: CreateLeaveApplicationSchema & { appliedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id, country: users.country })
        .from(users)
        .where(eq(users.id, data.userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const blockOutCheck = await checkBlockOutDates(
        data.startDate,
        data.endDate
    );
    if (blockOutCheck.isBlocked) {
        throw new Error(
            `Cannot apply for leave on blocked dates: ${blockOutCheck.blockOutDate?.reason}`
        );
    }

    const concurrentCheck = await checkConcurrentLeaveLimit(
        data.startDate,
        data.endDate
    );
    if (concurrentCheck.isExceeded) {
        throw new Error(
            `Maximum concurrent leave limit (${concurrentCheck.maxLimit}) reached for these dates`
        );
    }

    const totalDays = await calculateLeaveDays(
        data.startDate,
        data.endDate,
        data.isHalfDay ?? false,
        existingUser.country ?? undefined
    );

    let totalHours: number | null = null;
    if (
        data.leaveType === LEAVE_TYPES.TIME_OFF &&
        data.startTime &&
        data.endTime
    ) {
        totalHours = calculateTimeOffHours(data.startTime, data.endTime);
    }

    const year = new Date(data.startDate).getFullYear();

    // Validate leave quota for quota-backed leave types
    if ((QUOTA_LEAVE_TYPES as readonly string[]).includes(data.leaveType)) {
        await validateLeaveQuota(data.userId, year, data.leaveType, totalDays);
    }

    if (data.documentIds && data.documentIds.length > 0) {
        for (const docId of data.documentIds) {
            const [upload] = await db
                .select({
                    key: uploadTable.key,
                    isPublic: uploadTable.isPublic,
                })
                .from(uploadTable)
                .where(eq(uploadTable.id, docId));

            if (!upload) {
                throw new Error("Document upload not found!");
            }

            const doesFileExist = await storage.doesFileExist({
                key: upload.key,
                isPublic: upload.isPublic,
            });

            if (!doesFileExist) {
                throw new Error("Document file not found!");
            }
        }
    }

    const application = await db.transaction(async (tx) => {
        const [newApplication] = await tx
            .insert(leaveApplicationTable)
            .values({
                userId: data.userId,
                appliedBy: data.appliedBy,
                leaveType: data.leaveType,
                status: LEAVE_APPLICATION_STATUS.PENDING,
                startDate: data.startDate,
                endDate: data.endDate,
                startTime: data.startTime,
                endTime: data.endTime,
                isHalfDay: data.isHalfDay ?? false,
                halfDayPeriod: data.halfDayPeriod,
                reason: data.reason,
                othersDescription: data.othersDescription,
                totalDays: totalDays.toFixed(2),
                totalHours: totalHours?.toFixed(2),
                year,
            } satisfies NewLeaveApplication)
            .returning({ id: leaveApplicationTable.id });

        if (data.documentIds && data.documentIds.length > 0) {
            const documentValues = data.documentIds.map((uploadId) => ({
                leaveApplicationId: newApplication.id,
                uploadId,
            })) satisfies NewLeaveDocument[];

            await tx.insert(leaveDocumentTable).values(documentValues);

            await tx
                .update(uploadTable)
                .set({ status: UPLOAD_STATUSES.UPLOADED })
                .where(inArray(uploadTable.id, data.documentIds));
        }

        return newApplication;
    });

    const [[applicant], adminAccessList, managerRecords] = await Promise.all([
        db
            .select({ name: users.name })
            .from(users)
            .where(eq(users.id, data.appliedBy)),
        db
            .select({ userId: appAccessTable.userId })
            .from(appAccessTable)
            .where(
                and(
                    eq(appAccessTable.app, APPS.LEAVE_MANAGER),
                    eq(appAccessTable.accessType, APP_ACCESS_TYPES.ADMIN)
                )
            ),
        db
            .select({ managerId: userManagerTable.managerId })
            .from(userManagerTable)
            .where(eq(userManagerTable.userId, data.userId)),
    ]);

    const adminUserIds = adminAccessList.map((a) => a.userId);
    const notificationDescription = `${applicant?.name || "A team member"} has applied for ${data.leaveType.replace(/_/g, " ")} leave (${totalDays} day${Number(totalDays) !== 1 ? "s" : ""})`;

    const notificationPromises: Promise<unknown>[] = [];

    if (adminUserIds.length > 0) {
        notificationPromises.push(
            notificationService.sendToUsers(adminUserIds, {
                type: NOTIFICATION_TYPES.LEAVES.LEAVE_APPLICATION_SUBMITTED,
                title: "Leave Application Submitted",
                description: notificationDescription,
                link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/admin/applications`,
                priority: "high",
            })
        );
    }

    const managerIds = managerRecords
        .map((m) => m.managerId)
        .filter((id) => !adminUserIds.includes(id));

    if (managerIds.length > 0) {
        notificationPromises.push(
            notificationService.sendToUsers(managerIds, {
                type: NOTIFICATION_TYPES.LEAVES.LEAVE_APPLICATION_SUBMITTED,
                title: "Leave Application Submitted",
                description: notificationDescription,
                link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/applications/${application.id}`,
                priority: "high",
            })
        );
    }

    if (notificationPromises.length > 0) {
        await Promise.all(notificationPromises);
    }

    return application;
}

export async function getLeaveApplicationById(id: string) {
    const userAlias = alias(users, "user");
    const appliedByAlias = alias(users, "applied_by");
    const approvedByAlias = alias(users, "approved_by");
    const declinedByAlias = alias(users, "declined_by");
    const cancelledByAlias = alias(users, "cancelled_by");

    const [application] = await db
        .select(
            getLeaveApplicationSelect(
                userAlias,
                appliedByAlias,
                approvedByAlias,
                declinedByAlias,
                cancelledByAlias
            )
        )
        .from(leaveApplicationTable)
        .innerJoin(userAlias, eq(leaveApplicationTable.userId, userAlias.id))
        .innerJoin(
            appliedByAlias,
            eq(leaveApplicationTable.appliedBy, appliedByAlias.id)
        )
        .leftJoin(
            approvedByAlias,
            eq(leaveApplicationTable.approvedBy, approvedByAlias.id)
        )
        .leftJoin(
            declinedByAlias,
            eq(leaveApplicationTable.declinedBy, declinedByAlias.id)
        )
        .leftJoin(
            cancelledByAlias,
            eq(leaveApplicationTable.cancelledBy, cancelledByAlias.id)
        )
        .where(eq(leaveApplicationTable.id, id));

    if (!application) {
        return null;
    }

    const documents = await db
        .select({
            id: leaveDocumentTable.id,
            upload: {
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            },
        })
        .from(leaveDocumentTable)
        .innerJoin(uploadTable, eq(leaveDocumentTable.uploadId, uploadTable.id))
        .where(eq(leaveDocumentTable.leaveApplicationId, id));

    const documentsWithUrls = await Promise.all(
        documents.map(async (doc) => {
            const url = await storage.getFileUrl({
                key: doc.upload.key,
                isPublic: doc.upload.isPublic,
            });
            return {
                id: doc.id,
                upload: {
                    ...doc.upload,
                    url,
                },
            };
        })
    );

    return {
        id: application.id,
        user: {
            id: application.user.id as string,
            name: application.user.name as string | null,
        },
        appliedBy: {
            id: application.appliedBy.id as string,
            name: application.appliedBy.name as string | null,
        },
        leaveType: application.leaveType,
        status: application.status,
        startDate: application.startDate,
        endDate: application.endDate,
        startTime: application.startTime,
        endTime: application.endTime,
        isHalfDay: application.isHalfDay,
        halfDayPeriod: application.halfDayPeriod,
        reason: application.reason,
        othersDescription: application.othersDescription,
        totalDays: application.totalDays,
        totalHours: application.totalHours,
        approvedBy: application.approvedBy?.id
            ? {
                  id: application.approvedBy.id as string,
                  name: application.approvedBy.name as string | null,
              }
            : null,
        approvedAt: application.approvedAt?.toISOString() ?? null,
        declinedBy: application.declinedBy?.id
            ? {
                  id: application.declinedBy.id as string,
                  name: application.declinedBy.name as string | null,
              }
            : null,
        declinedAt: application.declinedAt?.toISOString() ?? null,
        declineReason: application.declineReason,
        cancelledBy: application.cancelledBy?.id
            ? {
                  id: application.cancelledBy.id as string,
                  name: application.cancelledBy.name as string | null,
              }
            : null,
        cancelledAt: application.cancelledAt?.toISOString() ?? null,
        year: application.year,
        createdAt: application.createdAt.toISOString(),
        documents: documentsWithUrls,
    };
}

export async function getLeaveApplications(
    params: ApiParams,
    filters?: {
        userId?: string;
        status?: LeaveApplicationStatusValue;
        year?: number;
        leaveType?: string;
        startDateFrom?: string;
        startDateTo?: string;
    }
) {
    const { sort, search } = params;
    const userAlias = alias(users, "user");
    const appliedByAlias = alias(users, "applied_by");
    const approvedByAlias = alias(users, "approved_by");
    const declinedByAlias = alias(users, "declined_by");
    const cancelledByAlias = alias(users, "cancelled_by");

    const conditions: SQL<unknown>[] = [];

    if (filters?.userId) {
        conditions.push(eq(leaveApplicationTable.userId, filters.userId));
    }

    if (filters?.status) {
        conditions.push(eq(leaveApplicationTable.status, filters.status));
    }

    if (filters?.year) {
        conditions.push(eq(leaveApplicationTable.year, filters.year));
    }

    if (filters?.leaveType) {
        conditions.push(
            eq(
                leaveApplicationTable.leaveType,
                filters.leaveType as LeaveTypeValue
            )
        );
    }

    if (filters?.startDateFrom) {
        conditions.push(
            sql`${leaveApplicationTable.startDate} >= ${filters.startDateFrom}`
        );
    }

    if (filters?.startDateTo) {
        conditions.push(
            sql`${leaveApplicationTable.startDate} <= ${filters.startDateTo}`
        );
    }

    const searchWhere = buildSearchQuery({
        table: leaveApplicationTable,
        search,
        searchColumns: ["leaveType", "reason"],
    });

    if (searchWhere) {
        conditions.push(searchWhere);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const sortingQuery = buildSortQuery({
        table: leaveApplicationTable,
        sort,
        sortColumns: ["startDate", "endDate", "createdAt"],
    });

    const query = db
        .select(
            getLeaveApplicationSelect(
                userAlias,
                appliedByAlias,
                approvedByAlias,
                declinedByAlias,
                cancelledByAlias
            )
        )
        .from(leaveApplicationTable)
        .innerJoin(userAlias, eq(leaveApplicationTable.userId, userAlias.id))
        .innerJoin(
            appliedByAlias,
            eq(leaveApplicationTable.appliedBy, appliedByAlias.id)
        )
        .leftJoin(
            approvedByAlias,
            eq(leaveApplicationTable.approvedBy, approvedByAlias.id)
        )
        .leftJoin(
            declinedByAlias,
            eq(leaveApplicationTable.declinedBy, declinedByAlias.id)
        )
        .leftJoin(
            cancelledByAlias,
            eq(leaveApplicationTable.cancelledBy, cancelledByAlias.id)
        )
        .where(where)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const applications = await query;

    const totalItemsCount = await getTotalCount({
        table: leaveApplicationTable,
        where,
    });

    // Fetch documents for all applications in one query
    const applicationIds = applications.map((app) => app.id);
    const allDocuments =
        applicationIds.length > 0
            ? await db
                  .select({
                      id: leaveDocumentTable.id,
                      leaveApplicationId: leaveDocumentTable.leaveApplicationId,
                      upload: {
                          id: uploadTable.id,
                          key: uploadTable.key,
                          isPublic: uploadTable.isPublic,
                      },
                  })
                  .from(leaveDocumentTable)
                  .innerJoin(
                      uploadTable,
                      eq(leaveDocumentTable.uploadId, uploadTable.id)
                  )
                  .where(
                      inArray(
                          leaveDocumentTable.leaveApplicationId,
                          applicationIds
                      )
                  )
            : [];

    // Generate signed URLs and group by application ID
    const documentsWithUrls = await Promise.all(
        allDocuments.map(async (doc) => {
            const url = await storage.getFileUrl({
                key: doc.upload.key,
                isPublic: doc.upload.isPublic,
            });
            return {
                leaveApplicationId: doc.leaveApplicationId,
                id: doc.id,
                upload: {
                    ...doc.upload,
                    url,
                },
            };
        })
    );

    const documentsByApplicationId = new Map<
        string,
        typeof documentsWithUrls
    >();
    for (const doc of documentsWithUrls) {
        const existing =
            documentsByApplicationId.get(doc.leaveApplicationId) ?? [];
        existing.push(doc);
        documentsByApplicationId.set(doc.leaveApplicationId, existing);
    }

    return {
        applications: applications.map((app) => {
            const appDocuments = (documentsByApplicationId.get(app.id) ?? [])
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                .map(({ leaveApplicationId, ...rest }) => rest);

            return {
                id: app.id,
                user: {
                    id: app.user.id as string,
                    name: app.user.name as string | null,
                },
                appliedBy: {
                    id: app.appliedBy.id as string,
                    name: app.appliedBy.name as string | null,
                },
                leaveType: app.leaveType,
                status: app.status,
                startDate: app.startDate,
                endDate: app.endDate,
                startTime: app.startTime,
                endTime: app.endTime,
                isHalfDay: app.isHalfDay,
                halfDayPeriod: app.halfDayPeriod,
                reason: app.reason,
                othersDescription: app.othersDescription,
                totalDays: app.totalDays,
                totalHours: app.totalHours,
                approvedBy: app.approvedBy?.id
                    ? {
                          id: app.approvedBy.id as string,
                          name: app.approvedBy.name as string | null,
                      }
                    : null,
                approvedAt: app.approvedAt?.toISOString() ?? null,
                declinedBy: app.declinedBy?.id
                    ? {
                          id: app.declinedBy.id as string,
                          name: app.declinedBy.name as string | null,
                      }
                    : null,
                declinedAt: app.declinedAt?.toISOString() ?? null,
                declineReason: app.declineReason,
                cancelledBy: app.cancelledBy?.id
                    ? {
                          id: app.cancelledBy.id as string,
                          name: app.cancelledBy.name as string | null,
                      }
                    : null,
                cancelledAt: app.cancelledAt?.toISOString() ?? null,
                year: app.year,
                createdAt: app.createdAt.toISOString(),
                documents: appDocuments,
            };
        }),
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function updateLeaveApplication(
    data: UpdateLeaveApplicationSchema & { id: string; userId: string }
) {
    const [existing] = await db
        .select({
            id: leaveApplicationTable.id,
            status: leaveApplicationTable.status,
            userId: leaveApplicationTable.userId,
            leaveType: leaveApplicationTable.leaveType,
            startTime: leaveApplicationTable.startTime,
            endTime: leaveApplicationTable.endTime,
            year: leaveApplicationTable.year,
        })
        .from(leaveApplicationTable)
        .where(eq(leaveApplicationTable.id, data.id));

    if (!existing) {
        throw new Error("Leave application not found!");
    }

    if (existing.status !== LEAVE_APPLICATION_STATUS.PENDING) {
        throw new Error("Can only update pending applications!");
    }

    const updateData: Partial<NewLeaveApplication> = {};

    if (data.startDate) updateData.startDate = data.startDate;
    if (data.endDate) updateData.endDate = data.endDate;
    if (data.startTime) updateData.startTime = data.startTime;
    if (data.endTime) updateData.endTime = data.endTime;
    if (data.isHalfDay !== undefined) updateData.isHalfDay = data.isHalfDay;
    if (data.halfDayPeriod) updateData.halfDayPeriod = data.halfDayPeriod;
    if (data.reason) updateData.reason = data.reason;
    if (data.othersDescription)
        updateData.othersDescription = data.othersDescription;

    if (data.startDate || data.endDate || data.isHalfDay !== undefined) {
        const [currentApp] = await db
            .select({
                startDate: leaveApplicationTable.startDate,
                endDate: leaveApplicationTable.endDate,
            })
            .from(leaveApplicationTable)
            .where(eq(leaveApplicationTable.id, data.id));

        const [userInfo] = await db
            .select({ country: users.country })
            .from(users)
            .where(eq(users.id, existing.userId));

        const totalDays = await calculateLeaveDays(
            data.startDate ?? currentApp.startDate,
            data.endDate ?? currentApp.endDate,
            data.isHalfDay ?? false,
            userInfo?.country ?? undefined
        );
        updateData.totalDays = totalDays.toFixed(2);
    }

    // Recalculate Time Off hours if times changed
    if (existing.leaveType === LEAVE_TYPES.TIME_OFF) {
        const newStartTime = data.startTime ?? existing.startTime;
        const newEndTime = data.endTime ?? existing.endTime;

        if (newStartTime && newEndTime) {
            const newTotalHours = calculateTimeOffHours(
                newStartTime,
                newEndTime
            );
            updateData.totalHours = newTotalHours.toFixed(2);
        }
    }

    // Validate leave quota for quota-backed leave types
    if ((QUOTA_LEAVE_TYPES as readonly string[]).includes(existing.leaveType)) {
        const newTotalDays = Number(updateData.totalDays ?? 0);
        if (newTotalDays > 0) {
            await validateLeaveQuota(
                existing.userId,
                existing.year,
                existing.leaveType,
                newTotalDays,
                data.id
            );
        }
    }

    await db.transaction(async (tx) => {
        if (Object.keys(updateData).length > 0) {
            await tx
                .update(leaveApplicationTable)
                .set(updateData)
                .where(eq(leaveApplicationTable.id, data.id));
        }

        if (data.documentIds && data.documentIds.length > 0) {
            // Validate document uploads inside transaction
            for (const docId of data.documentIds) {
                const [upload] = await tx
                    .select({
                        key: uploadTable.key,
                        isPublic: uploadTable.isPublic,
                    })
                    .from(uploadTable)
                    .where(eq(uploadTable.id, docId));

                if (!upload) {
                    throw new Error("Document upload not found!");
                }

                const doesFileExist = await storage.doesFileExist({
                    key: upload.key,
                    isPublic: upload.isPublic,
                });

                if (!doesFileExist) {
                    throw new Error("Document file not found!");
                }
            }

            const documentValues = data.documentIds.map((uploadId) => ({
                leaveApplicationId: data.id,
                uploadId,
            })) satisfies NewLeaveDocument[];

            await tx.insert(leaveDocumentTable).values(documentValues);

            await tx
                .update(uploadTable)
                .set({ status: UPLOAD_STATUSES.UPLOADED })
                .where(inArray(uploadTable.id, data.documentIds));
        }

        // Remove existing documents if requested
        if (data.removeDocumentIds && data.removeDocumentIds.length > 0) {
            await tx
                .delete(leaveDocumentTable)
                .where(
                    and(
                        eq(leaveDocumentTable.leaveApplicationId, data.id),
                        inArray(
                            leaveDocumentTable.uploadId,
                            data.removeDocumentIds
                        )
                    )
                );
        }
    });

    return { id: data.id };
}

function getLeaveTypeLabel(leaveType: string): string {
    const labels: Record<string, string> = {
        [LEAVE_TYPES.ANNUAL]: "Annual Leave",
        [LEAVE_TYPES.MEDICAL]: "Medical Leave",
        [LEAVE_TYPES.NO_PAY]: "No Pay Leave",
        [LEAVE_TYPES.COMPASSIONATE]: "Compassionate Leave",
        [LEAVE_TYPES.NATIONAL_SERVICE]: "National Service Leave",
        [LEAVE_TYPES.CHILDCARE]: "Childcare Leave",
        [LEAVE_TYPES.TIME_OFF]: "Time Off",
        [LEAVE_TYPES.OFF_IN_LIEU]: "Off-in-Lieu",
        [LEAVE_TYPES.OTHERS]: "Other Leave",
    };
    return labels[leaveType] || "Leave";
}

async function syncLeaveToTimeManager(leaveApplication: {
    id: string;
    userId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: string;
    isHalfDay: boolean;
    halfDayPeriod: string | null;
    approvedBy: string;
}): Promise<string> {
    const title = getLeaveTypeLabel(leaveApplication.leaveType);
    const FULL_DAY_HOURS = 8;
    const HALF_DAY_HOURS = 4;

    const [userInfo] = await db
        .select({ country: users.country })
        .from(users)
        .where(eq(users.id, leaveApplication.userId));

    const start = new Date(leaveApplication.startDate);
    const end = new Date(leaveApplication.endDate);
    const year = start.getFullYear();

    const holidays = await db
        .select({ date: publicHolidayTable.date })
        .from(publicHolidayTable)
        .where(
            and(
                eq(publicHolidayTable.year, year),
                userInfo?.country
                    ? eq(publicHolidayTable.country, userInfo.country)
                    : undefined
            )
        );

    const holidayDates = new Set(
        holidays.map((h) => new Date(h.date).toDateString())
    );

    const leaveDates: Date[] = [];
    const current = new Date(start);

    while (current <= end) {
        if (!isWeekend(current) && !holidayDates.has(current.toDateString())) {
            leaveDates.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }

    if (leaveDates.length === 0) {
        return JSON.stringify([]);
    }

    const isHalfDay = leaveApplication.isHalfDay;
    const hours = isHalfDay ? HALF_DAY_HOURS : FULL_DAY_HOURS;
    const isMorning = leaveApplication.halfDayPeriod === "morning";

    const timeEntryDataArray: NewTimeEntry[] = leaveDates.map((date) => {
        const dateString = date.toISOString().split("T")[0];
        return {
            title,
            type: TIME_ENTRY_TYPES.LEAVE,
            status: "confirmed",
            userId: leaveApplication.userId,
            createdBy: leaveApplication.approvedBy,
            date: dateString,
            startTime: isHalfDay ? (isMorning ? "09:30" : "14:30") : "09:30",
            endTime: isHalfDay ? (isMorning ? "13:30" : "18:30") : "18:30",
            durationInHours: hours.toFixed(2),
            category: TIME_ENTRY_CATEGORIES.ADMINISTRATIVE,
            allDay: !isHalfDay,
            isBillable: false,
            isHighPriority: false,
        };
    });

    const insertedEntries = await db
        .insert(timeEntryTable)
        .values(timeEntryDataArray)
        .returning({ id: timeEntryTable.id });

    const timeEntryIds = insertedEntries.map((entry) => entry.id);

    return JSON.stringify(timeEntryIds);
}

async function cancelTimeEntry(timeEntryIdJson: string): Promise<void> {
    let timeEntryIds: string[];

    if (timeEntryIdJson.startsWith("[")) {
        try {
            timeEntryIds = JSON.parse(timeEntryIdJson) as string[];
        } catch {
            timeEntryIds = [timeEntryIdJson];
        }
    } else {
        timeEntryIds = [timeEntryIdJson];
    }

    if (timeEntryIds.length === 0) {
        return;
    }

    await db
        .update(timeEntryTable)
        .set({ status: "cancelled" })
        .where(inArray(timeEntryTable.id, timeEntryIds));
}

export async function approveLeaveApplication(id: string, approvedBy: string) {
    const [existing] = await db
        .select({
            id: leaveApplicationTable.id,
            status: leaveApplicationTable.status,
            userId: leaveApplicationTable.userId,
            leaveType: leaveApplicationTable.leaveType,
            totalDays: leaveApplicationTable.totalDays,
            startDate: leaveApplicationTable.startDate,
            endDate: leaveApplicationTable.endDate,
            isHalfDay: leaveApplicationTable.isHalfDay,
            halfDayPeriod: leaveApplicationTable.halfDayPeriod,
        })
        .from(leaveApplicationTable)
        .where(eq(leaveApplicationTable.id, id));

    if (!existing) {
        throw new Error("Leave application not found!");
    }

    if (existing.status !== LEAVE_APPLICATION_STATUS.PENDING) {
        throw new Error("Can only approve pending applications!");
    }

    const timeEntryId = await syncLeaveToTimeManager({
        id: existing.id,
        userId: existing.userId,
        leaveType: existing.leaveType,
        startDate: existing.startDate,
        endDate: existing.endDate,
        totalDays: existing.totalDays,
        isHalfDay: existing.isHalfDay,
        halfDayPeriod: existing.halfDayPeriod,
        approvedBy,
    });

    await db
        .update(leaveApplicationTable)
        .set({
            status: LEAVE_APPLICATION_STATUS.APPROVED,
            approvedBy,
            approvedAt: new Date(),
            timeEntryId,
        })
        .where(eq(leaveApplicationTable.id, id));

    const [approver] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, approvedBy));

    await notificationService.sendToUser(existing.userId, {
        type: NOTIFICATION_TYPES.LEAVES.LEAVE_APPROVED,
        title: "Leave Approved",
        description: `Your ${existing.leaveType.replace("_", " ")} leave from ${existing.startDate} to ${existing.endDate} has been approved by ${approver?.name || "an admin"}`,
        link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/applications/${id}`,
        priority: "high",
    });

    return { id };
}

export async function declineLeaveApplication(
    id: string,
    declinedBy: string,
    reason: string
) {
    const [existing] = await db
        .select({
            id: leaveApplicationTable.id,
            status: leaveApplicationTable.status,
            userId: leaveApplicationTable.userId,
            leaveType: leaveApplicationTable.leaveType,
            startDate: leaveApplicationTable.startDate,
            endDate: leaveApplicationTable.endDate,
        })
        .from(leaveApplicationTable)
        .where(eq(leaveApplicationTable.id, id));

    if (!existing) {
        throw new Error("Leave application not found!");
    }

    if (existing.status !== LEAVE_APPLICATION_STATUS.PENDING) {
        throw new Error("Can only decline pending applications!");
    }

    await db
        .update(leaveApplicationTable)
        .set({
            status: LEAVE_APPLICATION_STATUS.DECLINED,
            declinedBy,
            declinedAt: new Date(),
            declineReason: reason,
        })
        .where(eq(leaveApplicationTable.id, id));

    const [decliner] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, declinedBy));

    await notificationService.sendToUser(existing.userId, {
        type: NOTIFICATION_TYPES.LEAVES.LEAVE_DECLINED,
        title: "Leave Declined",
        description: `Your ${existing.leaveType.replace("_", " ")} leave from ${existing.startDate} to ${existing.endDate} has been declined by ${decliner?.name || "an admin"}. Reason: ${reason}`,
        link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/applications/${id}`,
        priority: "high",
    });

    return { id };
}

export async function cancelLeaveApplication(id: string, cancelledBy: string) {
    const [existing] = await db
        .select({
            id: leaveApplicationTable.id,
            status: leaveApplicationTable.status,
            userId: leaveApplicationTable.userId,
            leaveType: leaveApplicationTable.leaveType,
            startDate: leaveApplicationTable.startDate,
            endDate: leaveApplicationTable.endDate,
            timeEntryId: leaveApplicationTable.timeEntryId,
        })
        .from(leaveApplicationTable)
        .where(eq(leaveApplicationTable.id, id));

    if (!existing) {
        throw new Error("Leave application not found!");
    }

    if (
        existing.status !== LEAVE_APPLICATION_STATUS.PENDING &&
        existing.status !== LEAVE_APPLICATION_STATUS.APPROVED
    ) {
        throw new Error("Can only cancel pending or approved applications!");
    }

    if (existing.timeEntryId) {
        await cancelTimeEntry(existing.timeEntryId);
    }

    await db
        .update(leaveApplicationTable)
        .set({
            status: LEAVE_APPLICATION_STATUS.CANCELLED,
            cancelledBy,
            cancelledAt: new Date(),
        })
        .where(eq(leaveApplicationTable.id, id));

    if (existing.userId !== cancelledBy) {
        const [canceller] = await db
            .select({ name: users.name })
            .from(users)
            .where(eq(users.id, cancelledBy));

        await notificationService.sendToUser(existing.userId, {
            type: NOTIFICATION_TYPES.LEAVES.LEAVE_CANCELLED,
            title: "Leave Cancelled",
            description: `Your ${existing.leaveType.replace("_", " ")} leave from ${existing.startDate} to ${existing.endDate} has been cancelled by ${canceller?.name || "an admin"}`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager/applications/${id}`,
            priority: "high",
        });
    }

    return { id };
}
