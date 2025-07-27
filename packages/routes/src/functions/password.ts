import { PASSWORD_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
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
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import { decrypt, encrypt } from "@gloo-work-portal/utils/password";
import type {
    CreatePasswordSchema,
    UpdatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { and, count, eq, inArray } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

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
        username: passwordTable.username,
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
    } = data;

    const encryptedPassword = await encrypt(password);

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
                throw new Error("One or more users not found!");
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

    return newPassword;
}

export async function updatePassword(
    data: UpdatePasswordSchema & { id: string }
) {
    const [existingPassword] = await db
        .select({ id: passwordTable.id })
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
    } = data;

    const passwordData: Partial<NewPassword> = {
        name,
        category,
        twoFactor,
        twoFactorDetails,
        username,
        url,
    };

    if (password) {
        const encryptedPassword = await encrypt(password);
        passwordData.password = encryptedPassword;
    }

    await db
        .update(passwordTable)
        .set(passwordData)
        .where(eq(passwordTable.id, data.id));

    return data.id;
}

export async function getAllPasswords(paginationParams: ApiPaginationParams) {
    const [{ totalPasswordsCount }] = await db
        .select({ totalPasswordsCount: count(passwordTable.id) })
        .from(passwordTable);

    const passwords = await db
        .select(getPasswordSelect())
        .from(passwordTable)
        .innerJoin(users, eq(passwordTable.createdBy, users.id))
        .limit(paginationParams.limit)
        .offset(paginationParams.offset);

    return {
        passwords,
        ...getPaginationMetadata({
            paginationParams,
            totalItemsCount: totalPasswordsCount,
        }),
    };
}

export async function getPasswordById(id: string) {
    const [password] = await db
        .select(getPasswordSelect())
        .from(passwordTable)
        .innerJoin(users, eq(passwordTable.createdBy, users.id))
        .where(eq(passwordTable.id, id));

    if (!password) {
        return null;
    }

    return password;
}

export async function deletePassword(id: string) {
    const existingPassword = await db
        .select({ id: passwordTable.id })
        .from(passwordTable)
        .where(eq(passwordTable.id, id));

    if (!existingPassword) {
        throw new Error("Password does not exist!");
    }

    await db.delete(passwordTable).where(eq(passwordTable.id, id));

    return id;
}

export async function getDecryptedPassword(id: string) {
    const [password] = await db
        .select({ encrypted: passwordTable.password })
        .from(passwordTable)
        .where(eq(passwordTable.id, id));

    if (!password) {
        return null;
    }

    const decryptedPassword = await decrypt(password.encrypted);

    return decryptedPassword;
}
