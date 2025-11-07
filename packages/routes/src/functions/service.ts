import type { Service } from "@gloo-work-portal/api-types";
import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    serviceCategoryTable,
    serviceTable,
    serviceUsersTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewService, NewServiceUser } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateServiceSchema,
    UpdateServiceSchema,
} from "@gloo-work-portal/validators/service";
import { SQL, and, eq, inArray } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name"];

function getServiceSelect() {
    return {
        id: serviceTable.id,
        name: serviceTable.name,
        description: serviceTable.description,

        createdBy: {
            id: users.id,
            name: users.name,
        },
        category: {
            id: serviceCategoryTable.id,
            name: serviceCategoryTable.name,
        },
    };
}

function getServiceUsersSelect() {
    return {
        userId: serviceUsersTable.userId,
        sHours: serviceUsersTable.sHours,
        nsHours: serviceUsersTable.nsHours,
        user: {
            id: users.id,
            name: users.name,
            baseCostPerHour: users.baseCostPerHour,
            agencyCostPerHour: users.agencyCostPerHour,
        },
    };
}

export async function createService(
    data: CreateServiceSchema & { createdBy: string }
) {
    const { name, description, assignedUsers, createdBy, categoryId } = data;

    const [category] = await db
        .select({ id: serviceCategoryTable.id })
        .from(serviceCategoryTable)
        .where(eq(serviceCategoryTable.id, categoryId));

    if (!category) {
        throw new Error("Service category not found!");
    }

    const userIds = assignedUsers.map((user) => user.userId);

    const usersData = await db
        .select({
            id: users.id,
            baseCostPerHour: users.baseCostPerHour,
            agencyCostPerHour: users.agencyCostPerHour,
        })
        .from(users)
        .where(inArray(users.id, userIds));

    if (usersData.length !== userIds.length) {
        throw new Error("One or more users not found!");
    }

    const service = await db.transaction(async (trx) => {
        const [service] = await trx
            .insert(serviceTable)
            .values({
                name,
                description,
                createdBy,
                categoryId,
            })
            .returning({
                id: serviceTable.id,
            });

        const serviceUsersData: NewServiceUser[] = assignedUsers.map((user) => {
            return {
                userId: user.userId,
                sHours: user.sHours.toString(),
                nsHours: user.nsHours.toString(),
                serviceId: service.id,
            };
        });

        await trx.insert(serviceUsersTable).values(serviceUsersData);

        return service;
    });

    return service;
}

export async function getAllServices(params: ApiParams) {
    const { sort, search } = params;

    const query = db
        .select(getServiceSelect())
        .from(serviceTable)
        .innerJoin(users, eq(serviceTable.createdBy, users.id))
        .innerJoin(
            serviceCategoryTable,
            eq(serviceTable.categoryId, serviceCategoryTable.id)
        )
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(serviceTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: serviceTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: serviceTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const services = await query.where(defaultWhere);

    const totalItemsCount = await getTotalCount({
        table: serviceTable,
        where: defaultWhere,
    });

    const result: Service[] = [];

    for (const service of services) {
        const serviceUsers = await db
            .select(getServiceUsersSelect())
            .from(serviceUsersTable)
            .innerJoin(users, eq(serviceUsersTable.userId, users.id))
            .where(eq(serviceUsersTable.serviceId, service.id));

        const agencyCost = serviceUsers
            .reduce(
                (acc, au) =>
                    acc +
                    (au.user.agencyCostPerHour ?? 0) *
                        (Number(au.sHours) + Number(au.nsHours)),
                0
            )
            .toFixed(2);

        const baseCost = serviceUsers
            .reduce(
                (acc, au) =>
                    acc +
                    (au.user.baseCostPerHour ?? 0) *
                        (Number(au.sHours) + Number(au.nsHours)),
                0
            )
            .toFixed(2);

        const suggestedCost = serviceUsers
            .reduce(
                (acc, au) =>
                    acc +
                    ((au.user.agencyCostPerHour ?? 0) * Number(au.sHours) +
                        (au.user.baseCostPerHour ?? 0) * Number(au.nsHours)),
                0
            )
            .toFixed(2);

        result.push({
            ...service,
            assignedUsers: serviceUsers,
            agencyCost,
            baseCost,
            suggestedCost,
        });
    }

    return {
        services: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getServiceById(id: string) {
    const [service] = await db
        .select(getServiceSelect())
        .from(serviceTable)
        .innerJoin(users, eq(serviceTable.createdBy, users.id))
        .innerJoin(
            serviceCategoryTable,
            eq(serviceTable.categoryId, serviceCategoryTable.id)
        )
        .where(and(eq(serviceTable.id, id), eq(serviceTable.isDeleted, false)));

    if (!service) {
        return null;
    }

    const serviceUsers = await db
        .select(getServiceUsersSelect())
        .from(serviceUsersTable)
        .innerJoin(users, eq(serviceUsersTable.userId, users.id))
        .where(eq(serviceUsersTable.serviceId, id));

    const agencyCost = serviceUsers
        .reduce(
            (acc, au) =>
                acc +
                (au.user.agencyCostPerHour ?? 0) *
                    (Number(au.sHours) + Number(au.nsHours)),
            0
        )
        .toFixed(2);

    const baseCost = serviceUsers
        .reduce(
            (acc, au) =>
                acc +
                (au.user.baseCostPerHour ?? 0) *
                    (Number(au.sHours) + Number(au.nsHours)),
            0
        )
        .toFixed(2);

    const suggestedCost = serviceUsers
        .reduce(
            (acc, au) =>
                acc +
                ((au.user.agencyCostPerHour ?? 0) * Number(au.sHours) +
                    (au.user.baseCostPerHour ?? 0) * Number(au.nsHours)),
            0
        )
        .toFixed(2);

    const result: Service = {
        ...service,
        assignedUsers: serviceUsers,
        agencyCost,
        baseCost,
        suggestedCost,
    };

    return result;
}

export async function updateService(
    data: UpdateServiceSchema & { id: string }
) {
    const [existingService] = await db
        .select({
            id: serviceTable.id,
        })
        .from(serviceTable)
        .where(
            and(eq(serviceTable.id, data.id), eq(serviceTable.isDeleted, false))
        );

    if (!existingService) {
        throw new Error("Service not found!");
    }

    const { description, name, categoryId, assignedUsers } = data;

    const serviceData: Partial<NewService> = {};

    if (name) {
        serviceData.name = name;
    }

    if (description) {
        serviceData.description = description;
    }

    if (categoryId) {
        const [category] = await db
            .select({ id: serviceCategoryTable.id })
            .from(serviceCategoryTable)
            .where(eq(serviceCategoryTable.id, categoryId));

        if (!category) {
            throw new Error("Service category not found!");
        }

        serviceData.categoryId = categoryId;
    }

    const serviceUsersData: NewServiceUser[] = [];

    if (assignedUsers) {
        const userIds = assignedUsers.map((user) => user.userId);

        const usersData = await db
            .select({
                id: users.id,
            })
            .from(users)
            .where(inArray(users.id, userIds));

        if (usersData.length !== userIds.length) {
            throw new Error("One or more users not found!");
        }

        assignedUsers.forEach((user) => {
            serviceUsersData.push({
                userId: user.userId,
                sHours: user.sHours.toString(),
                nsHours: user.nsHours.toString(),
                serviceId: data.id,
            });
        });
    }

    await db.transaction(async (trx) => {
        await trx
            .update(serviceTable)
            .set(serviceData)
            .where(eq(serviceTable.id, data.id));

        if (serviceUsersData.length > 0) {
            await trx
                .delete(serviceUsersTable)
                .where(eq(serviceUsersTable.serviceId, data.id));

            await trx.insert(serviceUsersTable).values(serviceUsersData);
        }
    });

    return data.id;
}

export async function deleteService(id: string) {
    const [existingService] = await db
        .select({ id: serviceTable.id })
        .from(serviceTable)
        .where(eq(serviceTable.id, id));

    if (!existingService) {
        throw new Error("Service not found!");
    }

    await db
        .update(serviceTable)
        .set({ isDeleted: true })
        .where(eq(serviceTable.id, id));

    return id;
}
