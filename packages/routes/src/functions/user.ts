import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    APP_ACCESS_TYPES,
    NOTIFICATION_TYPES,
    UPLOAD_STATUSES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    departmentTable,
    departmentUserTable,
    uploadTable,
    userManagerTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewUser } from "@gloo-work-portal/db/types";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import { notificationService } from "@gloo-work-portal/notifications";
import { storage } from "@gloo-work-portal/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateUserSchema,
    UpdateUserSchema,
} from "@gloo-work-portal/validators/user";
import { type SQL, and, eq, inArray, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { FREEBUSY_SCOPE_URL, WRITE_SCOPE_URL } from "./google-calendar/scope";
import { getPaginationMetadata } from "../utils/pagination";

async function getManagersForUsers(
    userIds: string[]
): Promise<Map<string, { id: string; name: string }[]>> {
    if (userIds.length === 0) return new Map();

    const managerAlias = alias(users, "manager");

    const records = await db
        .select({
            userId: userManagerTable.userId,
            managerId: managerAlias.id,
            managerName: managerAlias.name,
        })
        .from(userManagerTable)
        .innerJoin(
            managerAlias,
            eq(userManagerTable.managerId, managerAlias.id)
        )
        .where(inArray(userManagerTable.userId, userIds));

    const result = new Map<string, { id: string; name: string }[]>();
    for (const record of records) {
        const existing = result.get(record.userId) ?? [];
        existing.push({ id: record.managerId, name: record.managerName });
        result.set(record.userId, existing);
    }
    return result;
}

function getUserSelect() {
    return {
        id: users.id,
        type: users.type,
        role: users.role,
        baseCostPerHour: users.baseCostPerHour,
        agencyCostPerHour: users.agencyCostPerHour,
        country: users.country,
        description: users.description,
        discordUsername: users.discordUsername,
        email: users.email,
        emailVerified: users.emailVerified,
        phone: users.phone,
        name: users.name,
        title: users.title,
        birthday: users.birthday,
        availableHoursPerMonth: users.availableHoursPerMonth,
        startDate: users.startDate,
        hasGoogleCalendar: sql<boolean>`(
            CASE
                WHEN ${users.googleAccessToken} IS NOT NULL
                AND ${users.googleRefreshToken} IS NOT NULL
                THEN true
                ELSE false
            END
        )`.as("has_google_calendar"),
        googleEmail: users.googleEmail,
        googleConnectedAt: users.googleConnectedAt,
        googleScope: users.googleScope,
        // Mirror of `scopeNeedsUpgrade` in google-calendar/scope.ts — the
        // scope substrings are interpolated from the same constants so the
        // SQL and the TS helper cannot drift.
        googleScopeNeedsUpgrade: sql<boolean>`(
            CASE
                WHEN ${users.googleAccessToken} IS NULL OR ${users.googleRefreshToken} IS NULL THEN false
                WHEN ${users.googleScope} IS NULL THEN true
                WHEN ${users.googleScope} LIKE ${`%${WRITE_SCOPE_URL}%`}
                     AND ${users.googleScope} LIKE ${`%${FREEBUSY_SCOPE_URL}%`} THEN false
                ELSE true
            END
        )`.as("google_scope_needs_upgrade"),
        image: {
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
            url: sql`null`,
        },
        department: {
            id: departmentTable.id,
            name: departmentTable.name,
        },
    };
}

export async function createUser(data: CreateUserSchema) {
    const {
        name,
        email,
        type,
        agencyCostPerHour,
        baseCostPerHour,
        description,
        country,
        imageId,
        discordUsername,
        phone,
        role,
        title,
        departmentId,
        birthday,
        availableHoursPerMonth,
        startDate,
        managerIds,
    } = data;

    // Check if email already exists
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email));

    if (existingUser) {
        throw new Error("A user with this email already exists!");
    }

    const [department] = await db
        .select({ id: departmentTable.id })
        .from(departmentTable)
        .where(eq(departmentTable.id, departmentId));

    if (!department) {
        throw new Error("Department not found!");
    }

    const userData: NewUser = {
        name,
        email,
        type,
        baseCostPerHour,
        agencyCostPerHour,
        description,
        country,
        discordUsername,
        phone,
        role,
        title,
        birthday: birthday ?? null,
        availableHoursPerMonth: availableHoursPerMonth ?? null,
        startDate: startDate ?? null,
    };

    if (imageId) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
            .from(uploadTable)
            .where(eq(uploadTable.id, imageId));

        if (!upload) {
            throw new Error("Upload not found!");
        }

        const doesFileExist = await storage.doesFileExist({
            key: upload.key,
            isPublic: upload.isPublic,
        });

        if (!doesFileExist) {
            throw new Error("Upload not found!");
        }

        userData.imageId = imageId;
    }

    const user = await db.transaction(async (tx) => {
        const [user] = await tx.insert(users).values(userData).returning({
            id: users.id,
        });

        if (userData.imageId) {
            await tx
                .update(uploadTable)
                .set({
                    status: UPLOAD_STATUSES.UPLOADED,
                })
                .where(eq(uploadTable.id, userData.imageId));
        }

        await tx.insert(departmentUserTable).values({
            departmentId,
            userId: user.id,
        });

        if (managerIds && managerIds.length > 0) {
            const validManagerIds = managerIds.filter((id) => id !== user.id);
            if (validManagerIds.length > 0) {
                await tx.insert(userManagerTable).values(
                    validManagerIds.map((managerId) => ({
                        userId: user.id,
                        managerId,
                    }))
                );
            }
        }

        return user;
    });

    await notificationService.sendToUser(user.id, {
        title: "Welcome to Gloo Work Portal!",
        type: NOTIFICATION_TYPES.USERS.NEW_USER_CREATED,
        description: `You have been added to the Gloo Work Portal.`,
        priority: "high",
    });

    return user;
}

export async function getAllUsers(params: ApiParams) {
    const { sort, search } = params;

    let defaultWhere = eq(users.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: users,
        search,
        searchColumns: ["name"],
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: users,
        sort,
        sortColumns: ["name"],
    });

    const query = db
        .select(getUserSelect())
        .from(users)
        .leftJoin(uploadTable, eq(uploadTable.id, users.imageId))
        .leftJoin(departmentUserTable, eq(departmentUserTable.userId, users.id))
        .leftJoin(
            departmentTable,
            eq(departmentTable.id, departmentUserTable.departmentId)
        )
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const userRecords = await query;

    const userIds = userRecords.map((u) => u.id);

    const [managersMap, allAppAccesses] = await Promise.all([
        getManagersForUsers(userIds),
        userIds.length > 0
            ? db
                  .select({
                      userId: appAccessTable.userId,
                      app: appAccessTable.app,
                      accessType: appAccessTable.accessType,
                  })
                  .from(appAccessTable)
                  .where(inArray(appAccessTable.userId, userIds))
            : Promise.resolve([]),
    ]);

    const appAccessMap = new Map<
        string,
        { app: AppValue; accessType: AppAccessTypeValue }[]
    >();
    for (const access of allAppAccesses) {
        const existing = appAccessMap.get(access.userId) ?? [];
        existing.push({ app: access.app, accessType: access.accessType });
        appAccessMap.set(access.userId, existing);
    }

    const usersWithUrl = await Promise.all(
        userRecords.map(async (user) => {
            const appAccesses = appAccessMap.get(user.id) ?? [];
            const managers = managersMap.get(user.id) ?? [];

            if (!user.image?.key) {
                return {
                    ...user,
                    managers,
                    image: {
                        id: null,
                        key: null,
                        isPublic: null,
                        url: null,
                    },
                    appAccesses,
                };
            }

            const url = await storage.getFileUrl({
                key: user.image.key,
                isPublic: user.image.isPublic,
            });

            return {
                ...user,
                managers,
                image: {
                    ...user.image,
                    url,
                },
                appAccesses,
            };
        })
    );

    const totalItemsCount = await getTotalCount({
        table: users,
        where: defaultWhere,
    });

    return {
        users: usersWithUrl,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getUserById(id: string) {
    const [user] = await db
        .select(getUserSelect())
        .from(users)
        .leftJoin(uploadTable, eq(uploadTable.id, users.imageId))
        .leftJoin(departmentUserTable, eq(departmentUserTable.userId, users.id))
        .leftJoin(
            departmentTable,
            eq(departmentTable.id, departmentUserTable.departmentId)
        )
        .where(and(eq(users.id, id), eq(users.isDeleted, false)));

    if (!user) {
        return null;
    }

    const [appAccesses, managersMap] = await Promise.all([
        db
            .select({
                app: appAccessTable.app,
                accessType: appAccessTable.accessType,
            })
            .from(appAccessTable)
            .where(eq(appAccessTable.userId, id)),
        getManagersForUsers([id]),
    ]);

    const managers = managersMap.get(id) ?? [];

    if (!user.image?.key) {
        return {
            ...user,
            managers,
            image: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
            appAccesses,
        };
    }

    const url = await storage.getFileUrl({
        key: user.image.key,
        isPublic: user.image.isPublic,
    });

    return {
        ...user,
        managers,
        image: {
            ...user.image,
            url,
        },
        appAccesses,
    };
}

export async function deleteUser(id: string) {
    const existingUser = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, id));

    if (!existingUser) {
        throw new Error("User does not exist!");
    }

    await db.update(users).set({ isDeleted: true }).where(eq(users.id, id));

    return id;
}

export async function updateUser(data: UpdateUserSchema & { id: string }) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, data.id), eq(users.isDeleted, false)));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const {
        name,
        baseCostPerHour,
        agencyCostPerHour,
        description,
        country,
        imageId,
        discordUsername,
        phone,
        role,
        title,
        type,
        departmentId,
        birthday,
        availableHoursPerMonth,
        startDate,
        managerIds,
    } = data;

    const userData: Partial<NewUser> = {};

    if (name !== undefined) userData.name = name;
    if (baseCostPerHour !== undefined)
        userData.baseCostPerHour = baseCostPerHour;
    if (agencyCostPerHour !== undefined)
        userData.agencyCostPerHour = agencyCostPerHour;
    if (description !== undefined) userData.description = description || null;
    if (country !== undefined) userData.country = country || null;
    if (discordUsername !== undefined)
        userData.discordUsername = discordUsername || null;
    if (phone !== undefined) userData.phone = phone || null;
    if (role !== undefined) userData.role = role || null;
    if (title !== undefined) userData.title = title || null;
    if (birthday !== undefined) {
        userData.birthday = birthday ?? null;
    }
    if (availableHoursPerMonth !== undefined) {
        userData.availableHoursPerMonth = availableHoursPerMonth ?? null;
    }
    if (startDate !== undefined) {
        userData.startDate = startDate ?? null;
    }

    if (type !== undefined) {
        userData.type = type;
    }

    if (imageId !== undefined) {
        if (imageId) {
            const [upload] = await db
                .select({
                    key: uploadTable.key,
                    isPublic: uploadTable.isPublic,
                })
                .from(uploadTable)
                .where(eq(uploadTable.id, imageId));

            if (!upload) {
                throw new Error("Upload not found!");
            }

            const doesFileExist = await storage.doesFileExist({
                key: upload.key,
                isPublic: upload.isPublic,
            });

            if (!doesFileExist) {
                throw new Error("Upload not found!");
            }

            userData.imageId = imageId;
        } else {
            userData.imageId = null;
        }
    }

    await db.transaction(async (tx) => {
        if (departmentId !== undefined) {
            const [department] = await tx
                .select({ id: departmentTable.id })
                .from(departmentTable)
                .where(eq(departmentTable.id, departmentId));

            if (!department) {
                throw new Error("Department not found!");
            }

            await tx
                .delete(departmentUserTable)
                .where(eq(departmentUserTable.userId, data.id));

            await tx
                .insert(departmentUserTable)
                .values({ departmentId, userId: data.id });
        }

        if (Object.entries(userData).length > 0) {
            await tx.update(users).set(userData).where(eq(users.id, data.id));
        }

        if (userData.imageId) {
            await tx
                .update(uploadTable)
                .set({
                    status: UPLOAD_STATUSES.UPLOADED,
                })
                .where(eq(uploadTable.id, userData.imageId));
        }

        if (managerIds !== undefined) {
            await tx
                .delete(userManagerTable)
                .where(eq(userManagerTable.userId, data.id));

            const validManagerIds = managerIds.filter((id) => id !== data.id);
            if (validManagerIds.length > 0) {
                await tx.insert(userManagerTable).values(
                    validManagerIds.map((managerId) => ({
                        userId: data.id,
                        managerId,
                    }))
                );
            }
        }
    });

    return data.id;
}

export async function getUsersWithAppAccess(app: AppValue) {
    return db
        .selectDistinct({
            id: users.id,
            name: users.name,
        })
        .from(users)
        .leftJoin(appAccessTable, eq(appAccessTable.userId, users.id))
        .where(
            and(
                eq(users.isDeleted, false),
                or(
                    eq(users.type, USER_TYPES.ADMIN),
                    and(
                        eq(appAccessTable.app, app),
                        inArray(appAccessTable.accessType, [
                            APP_ACCESS_TYPES.ADMIN,
                            APP_ACCESS_TYPES.USER,
                        ])
                    )
                )
            )
        )
        .orderBy(users.name);
}

export async function searchUsersByName(
    query: string,
    userId: string,
    options?: { includeSelf?: boolean }
) {
    const trimmedQuery = query.trim();
    const excludeSelf = !options?.includeSelf;

    // If query is empty, return any 20 users
    if (!trimmedQuery) {
        return await db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
            })
            .from(users)
            .where(
                and(
                    eq(users.isDeleted, false),
                    excludeSelf ? ne(users.id, userId) : undefined
                )
            )
            .orderBy(users.createdAt)
            .limit(20);
    }

    const userRecords = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
        })
        .from(users)
        .where(
            and(
                sql`(
                to_tsvector('english', ${users.name})
                @@ plainto_tsquery('english', ${trimmedQuery})
                OR ${users.name} ILIKE ${"%" + trimmedQuery + "%"}
              )`,
                eq(users.isDeleted, false),
                excludeSelf ? ne(users.id, userId) : undefined
            )
        )
        .limit(6);

    return userRecords;
}
