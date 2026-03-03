import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    departmentTable,
    departmentUserTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import { SQL, and, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getTeamDirectoryUserSelect() {
    return {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        country: users.country,
        discordUsername: users.discordUsername,
        title: users.title,
        role: users.role,
        birthday: users.birthday,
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

export async function getAllTeamDirectoryUsers(params: ApiParams) {
    const { sort, search } = params;

    let defaultWhere = eq(users.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: users,
        search,
        searchColumns: ["name"],
    });

    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: users,
        sort,
        sortColumns: ["name"],
    });

    const query = db
        .select(getTeamDirectoryUserSelect())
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

    const usersWithUrl = await Promise.all(
        userRecords.map(async (user) => {
            if (!user.image?.key) {
                return {
                    ...user,
                    image: {
                        id: null,
                        key: null,
                        isPublic: null,
                        url: null,
                    },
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

export async function getTeamDirectoryUserById(id: string) {
    const [user] = await db
        .select(getTeamDirectoryUserSelect())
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

    if (!user.image?.key) {
        return {
            ...user,
            image: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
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
    };
}
