import { db } from "@gloo-work-portal/db";
import { passwordTable, users } from "@gloo-work-portal/db/schemas";
import type { NewPassword } from "@gloo-work-portal/db/types";
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import { decrypt, encrypt } from "@gloo-work-portal/utils/password";
import type {
    CreatePasswordSchema,
    UpdatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { count, eq } from "drizzle-orm";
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
    };

    const [newPassword] = await db
        .insert(passwordTable)
        .values(passwordData)
        .returning({
            id: passwordTable.id,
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
