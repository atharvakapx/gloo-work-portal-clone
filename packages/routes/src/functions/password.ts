import type { Password } from "@gloo-work-portal/api-types";
import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    NOTIFICATION_TYPES,
    PASSWORD_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    passwordAccessTable,
    passwordTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewPassword,
    NewPasswordAccess,
} from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import type { ApiParams } from "@gloo-work-portal/types/api";
import { decrypt, encrypt } from "@gloo-work-portal/utils/password";
import type {
    CreatePasswordSchema,
    UpdatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { SQL, and, count, eq, inArray, or } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "username", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name", "username"];

function getPasswordSelect() {
    return {
        id: passwordTable.id,
        category: passwordTable.category,
        accessType: passwordTable.accessType,
        name: passwordTable.name,
        password: passwordTable.password,
        twoFactor: passwordTable.twoFactor,
        twoFactorDetails: passwordTable.twoFactorDetails,
        url: passwordTable.url,
        isPasswordRequired: passwordTable.isPasswordRequired,
        username: passwordTable.username,
        additionalNote: passwordTable.additionalNote,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createPassword(
    data: CreatePasswordSchema & { createdBy: string }
) {
    const {
        name,
        category,
        twoFactor,
        password,
        url,
        username,
        twoFactorDetails,
        createdBy,
        accessType,
        sharedWithUsers,
        additionalNote,
        isPasswordRequired,
    } = data;

    let encryptedPassword = undefined;

    if (password) {
        encryptedPassword = await encrypt(password);
    }

    const passwordData: NewPassword = {
        name,
        url,
        username,
        twoFactor,
        twoFactorDetails,
        category,
        password: encryptedPassword,
        createdBy,
        accessType,
        additionalNote,
        isPasswordRequired,
    };

    const passwordAccessData: NewPasswordAccess[] = [];

    const newPassword = await db.transaction(async (trx) => {
        const [newPassword] = await trx
            .insert(passwordTable)
            .values(passwordData)
            .returning({
                id: passwordTable.id,
            });

        if (accessType === PASSWORD_ACCESS_TYPES.PRIVATE) {
            passwordAccessData.push({
                passwordId: newPassword.id,
                userId: createdBy,
            });
        } else if (accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
            if (!sharedWithUsers) {
                throw new Error(
                    "sharedWithUsers can't be null when access type is sharedToUsers!"
                );
            }

            const existingUsers = await trx
                .select({ id: users.id })
                .from(users)
                .where(
                    and(
                        inArray(users.id, sharedWithUsers),
                        eq(users.isDeleted, false)
                    )
                );

            if (existingUsers.length !== sharedWithUsers.length) {
                throw new Error("One or more users do not exist.");
            }

            for (const user of existingUsers) {
                passwordAccessData.push({
                    passwordId: newPassword.id,
                    userId: user.id,
                });
            }
        }

        if (passwordAccessData.length > 0) {
            await trx.insert(passwordAccessTable).values(passwordAccessData);
        }

        return newPassword;
    });

    // Send notifications based on access type
    if (accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_ALL) {
        // Notify all active users except creator
        const allUsers = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.isDeleted, false));

        const userIds = allUsers
            .map((u) => u.id)
            .filter((id) => id !== createdBy);

        if (userIds.length > 0) {
            await notificationService.sendToUsers(userIds, {
                type: NOTIFICATION_TYPES.PASSWORDS.PASSWORD_SHARED,
                title: "New Password Shared",
                description: `A new password "${name}" has been shared with everyone`,
                link: `${API_ENV.WEBAPP_URL}/dashboard/password-manager`,
                priority: "medium",
            });
        }
    } else if (
        accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS &&
        sharedWithUsers
    ) {
        // Notify specific users
        await notificationService.sendToUsers(sharedWithUsers, {
            type: NOTIFICATION_TYPES.PASSWORDS.PASSWORD_ACCESS_GRANTED,
            title: "Password Access Granted",
            description: `You have been granted access to password "${name}"`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/password-manager`,
            priority: "medium",
        });
    }

    return newPassword;
}

export async function updatePassword(
    data: UpdatePasswordSchema & { id: string }
) {
    const [existingPassword] = await db
        .select({
            id: passwordTable.id,
            accessType: passwordTable.accessType,
            createdBy: passwordTable.createdBy,
        })
        .from(passwordTable)
        .where(eq(passwordTable.id, data.id));

    if (!existingPassword) {
        throw new Error("Password not found!");
    }

    const {
        name,
        category,
        twoFactor,
        password,
        url,
        twoFactorDetails,
        username,
        accessType,
        sharedWithUsers,
        additionalNote,
        isPasswordRequired,
    } = data;

    const passwordData: Partial<NewPassword> = {};

    if (name) passwordData.name = name;

    if (category) passwordData.category = category;

    if (twoFactor) passwordData.twoFactor = twoFactor;

    if (twoFactorDetails) passwordData.twoFactorDetails = twoFactorDetails;

    if (additionalNote) passwordData.additionalNote = additionalNote;

    if (username) passwordData.username = username;

    if (url) passwordData.url = url;

    if (accessType) passwordData.accessType = accessType;

    if (isPasswordRequired !== undefined) {
        passwordData.isPasswordRequired = isPasswordRequired;

        // If password is not required, clear the password field
        if (!isPasswordRequired) {
            passwordData.password = null;
        }
    }

    if (password !== undefined) {
        if (password && isPasswordRequired !== false) {
            const encryptedPassword = await encrypt(password);
            passwordData.password = encryptedPassword;
        } else if (!password && isPasswordRequired === false) {
            // Explicitly set to null when password is cleared and not required
            passwordData.password = null;
        }
    }

    await db.transaction(async (trx) => {
        if (accessType) {
            // Clear existing access records
            await trx
                .delete(passwordAccessTable)
                .where(eq(passwordAccessTable.passwordId, data.id));

            // Re-insert based on new accessType
            if (accessType === PASSWORD_ACCESS_TYPES.PRIVATE) {
                await trx.insert(passwordAccessTable).values({
                    passwordId: data.id,
                    userId: existingPassword.createdBy,
                });
            }

            if (accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
                if (!sharedWithUsers || sharedWithUsers.length === 0) {
                    throw new Error(
                        "sharedWithUsers must be provided and non-empty when accessType is SHARED_TO_USERS."
                    );
                }

                const existingUsers = await trx
                    .select({ id: users.id })
                    .from(users)
                    .where(
                        and(
                            inArray(users.id, sharedWithUsers),
                            eq(users.isDeleted, false)
                        )
                    );

                if (existingUsers.length !== sharedWithUsers.length) {
                    throw new Error(
                        "One or more users in sharedWithUsers do not exist or are deleted."
                    );
                }

                const accessData: NewPasswordAccess[] = existingUsers.map(
                    (user) => ({
                        passwordId: data.id,
                        userId: user.id,
                    })
                );

                await trx.insert(passwordAccessTable).values(accessData);
            }
        }

        if (Object.keys(passwordData).length > 0) {
            await trx
                .update(passwordTable)
                .set(passwordData)
                .where(eq(passwordTable.id, data.id));
        }
    });

    return data.id;
}

async function fetchPasswordUsers(id: string) {
    return await db
        .select({
            id: users.id,
            name: users.name,
        })
        .from(passwordAccessTable)
        .innerJoin(users, eq(users.id, passwordAccessTable.userId))
        .where(
            and(
                eq(passwordAccessTable.passwordId, id),
                eq(users.isDeleted, false)
            )
        );
}

export async function getAllPasswordsOfUser(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { sort, search } = params;

    const searchWhere = buildSearchQuery({
        table: passwordTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    let defaultWhere = and(
        or(
            eq(passwordTable.createdBy, userId),
            eq(passwordTable.accessType, PASSWORD_ACCESS_TYPES.SHARED_TO_ALL),
            eq(passwordAccessTable.userId, userId)
        ),
        eq(passwordTable.isDeleted, false)
    );

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere);
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: passwordTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    const query = db
        .select(getPasswordSelect())
        .from(passwordTable)
        .innerJoin(users, eq(passwordTable.createdBy, users.id))
        .leftJoin(
            passwordAccessTable,
            eq(passwordAccessTable.passwordId, passwordTable.id)
        )
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const passwords = await query;

    const result: Password[] = [];

    for (const password of passwords) {
        if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
            const sharedUsers = await db
                .select({
                    id: users.id,
                    name: users.name,
                })
                .from(passwordAccessTable)
                .innerJoin(users, eq(users.id, passwordAccessTable.userId))
                .where(eq(passwordAccessTable.passwordId, password.id));

            result.push({ ...password, sharedWithUsers: sharedUsers });
        } else {
            result.push(password);
        }
    }

    const [{ totalPasswordsCount }] = await db
        .select({ totalPasswordsCount: count(passwordTable.id) })
        .from(passwordTable)
        .leftJoin(
            passwordAccessTable,
            eq(passwordAccessTable.passwordId, passwordTable.id)
        )
        .where(defaultWhere);

    return {
        passwords: result,
        ...getPaginationMetadata({
            totalItemsCount: totalPasswordsCount,
            paginationParams: params,
        }),
    };
}

export async function getPasswordById(id: string, userId: string) {
    const [password] = await db
        .select(getPasswordSelect())
        .from(passwordTable)
        .innerJoin(users, eq(passwordTable.createdBy, users.id))
        .where(
            and(eq(passwordTable.id, id), eq(passwordTable.isDeleted, false))
        );

    if (!password) {
        return null;
    }

    if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_ALL) {
        return password;
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId));

    if (!user) return null;

    if (user.type === USER_TYPES.ADMIN) {
        return password;
    }

    if (password.accessType === PASSWORD_ACCESS_TYPES.PRIVATE) {
        return password.createdBy.id === user.id ? password : null;
    }

    if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
        const [haveAccess] = await db
            .select()
            .from(passwordAccessTable)
            .where(
                and(
                    eq(passwordAccessTable.userId, userId),
                    eq(passwordAccessTable.passwordId, id)
                )
            );

        if (!haveAccess) return null;

        const users = await fetchPasswordUsers(id);

        return { ...password, sharedWithUsers: users } satisfies Password;
    }

    return null;
}

export async function deletePassword({ id }: { id: string }) {
    const [existingPassword] = await db
        .select({
            id: passwordTable.id,
            createdBy: passwordTable.createdBy,
        })
        .from(passwordTable)
        .where(eq(passwordTable.id, id));

    if (!existingPassword) {
        throw new Error(`Password with ID ${id} not found.`);
    }

    await db
        .update(passwordTable)
        .set({
            isDeleted: true,
        })
        .where(eq(passwordTable.id, id));

    return id;
}

export async function getDecryptedPassword(id: string, userId: string) {
    const [password] = await db
        .select({
            encrypted: passwordTable.password,
            isPasswordRequired: passwordTable.isPasswordRequired,
            accessType: passwordTable.accessType,
            createdBy: passwordTable.createdBy,
        })
        .from(passwordTable)
        .where(
            and(eq(passwordTable.id, id), eq(passwordTable.isDeleted, false))
        );

    if (!password) {
        return null;
    }

    if (!password.isPasswordRequired) {
        return null; // Return null for records that don't require passwords
    }

    if (!password.encrypted) {
        throw new Error("Password is required but hasn't been set.");
    }

    // SHARED_TO_ALL – no auth check needed
    if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_ALL) {
        return await decrypt(password.encrypted);
    }

    // Fetch user only if needed
    const [user] = await db
        .select({ type: users.type, id: users.id })
        .from(users)
        .where(eq(users.id, userId));

    if (!user) return null;

    const isAdmin = user.type === USER_TYPES.ADMIN;

    if (password.accessType === PASSWORD_ACCESS_TYPES.PRIVATE) {
        if (!isAdmin && password.createdBy !== user.id) {
            return null;
        }
    }

    if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
        if (!isAdmin) {
            const [haveAccess] = await db
                .select()
                .from(passwordAccessTable)
                .where(
                    and(
                        eq(passwordAccessTable.userId, userId),
                        eq(passwordAccessTable.passwordId, id)
                    )
                );

            if (!haveAccess) {
                return null;
            }
        }
    }

    return await decrypt(password.encrypted);
}

export async function getAllPasswords(params: ApiParams) {
    const { sort, search } = params;

    let defaultWhere = eq(passwordTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: passwordTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    const sortingQuery = buildSortQuery({
        table: passwordTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const query = db
        .select(getPasswordSelect())
        .from(passwordTable)
        .innerJoin(users, eq(passwordTable.createdBy, users.id))
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const passwords = await query;

    const totalItemsCount = await getTotalCount({
        table: passwordTable,
        where: defaultWhere,
    });

    const result: Password[] = [];

    for (const password of passwords) {
        if (password.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS) {
            const sharedUsers = await db
                .select({
                    id: users.id,
                    name: users.name,
                })
                .from(passwordAccessTable)
                .innerJoin(users, eq(users.id, passwordAccessTable.userId))
                .where(eq(passwordAccessTable.passwordId, password.id));

            result.push({ ...password, sharedWithUsers: sharedUsers });
        } else {
            result.push(password);
        }
    }

    return {
        passwords: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}
