import { UPLOAD_STATUSES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewUser } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import type {
    CreateUserSchema,
    UpdateUserSchema,
} from "@gloo-work-portal/validators/user";
import { and, count, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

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
        image: {
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
            url: sql`null`,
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
    } = data;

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

        return user;
    });

    return user;
}

export async function getAllUsers(paginationParams: ApiPaginationParams) {
    const [{ totalUsersCount }] = await db
        .select({ totalUsersCount: count(users.id) })
        .from(users)
        .where(eq(users.isDeleted, false));

    const userRecords = await db
        .select(getUserSelect())
        .from(users)
        .leftJoin(uploadTable, eq(uploadTable.id, users.imageId))
        .where(eq(users.isDeleted, false))
        .limit(paginationParams.limit)
        .offset(paginationParams.offset);

    const usersWithUrl = await Promise.all(
        userRecords.map(async (user) => {
            const appAccesses = await db
                .select({
                    app: appAccessTable.app,
                    accessType: appAccessTable.accessType,
                })
                .from(appAccessTable)
                .where(eq(appAccessTable.userId, user.id));

            if (!user.image?.key) {
                return {
                    ...user,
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
                image: {
                    ...user.image,
                    url,
                },
                appAccesses,
            };
        })
    );

    return {
        users: usersWithUrl,
        ...getPaginationMetadata({
            paginationParams,
            totalItemsCount: totalUsersCount,
        }),
    };
}

export async function getUserById(id: string) {
    const [user] = await db
        .select(getUserSelect())
        .from(users)
        .leftJoin(uploadTable, eq(uploadTable.id, users.imageId))
        .where(and(eq(users.id, id), eq(users.isDeleted, false)));

    if (!user) {
        return null;
    }

    const appAccesses = await db
        .select({
            app: appAccessTable.app,
            accessType: appAccessTable.accessType,
        })
        .from(appAccessTable)
        .where(eq(appAccessTable.userId, id));

    if (!user.image?.key) {
        return {
            ...user,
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
    } = data;

    const userData: Partial<NewUser> = {
        name,
        baseCostPerHour,
        agencyCostPerHour,
        description,
        country,
        discordUsername,
        phone,
        role,
        title,
    };

    if (type) {
        userData.type = type;
    }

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

    await db.transaction(async (tx) => {
        await tx.update(users).set(userData).where(eq(users.id, data.id));

        if (userData.imageId) {
            await tx
                .update(uploadTable)
                .set({
                    status: UPLOAD_STATUSES.UPLOADED,
                })
                .where(eq(uploadTable.id, userData.imageId));
        }
    });

    return data.id;
}
