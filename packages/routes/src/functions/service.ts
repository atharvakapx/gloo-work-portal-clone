import type { Service } from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    departmentTable,
    departmentUserTable,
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
import { SQL, and, eq, ilike, inArray, or } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "createdAt"];
// const ALLOWED_SEARCH_COLUMNS = ["name"];
const ALLOWED_FILTER_COLUMNS = ["categoryId"];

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
        bHours: serviceUsersTable.bHours,
        nbHours: serviceUsersTable.nbHours,
        user: {
            id: users.id,
            name: users.name,
            baseCostPerHour: users.baseCostPerHour,
            agencyCostPerHour: users.agencyCostPerHour,
        },
        department: {
            id: departmentTable.id,
            name: departmentTable.name,
            baseRatePerHour: departmentTable.baseRatePerHour,
            agencyRatePerHour: departmentTable.agencyRatePerHour,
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
                bHours: user.bHours.toString(),
                nbHours: user.nbHours.toString(),
                serviceId: service.id,
            };
        });

        await trx.insert(serviceUsersTable).values(serviceUsersData);

        return service;
    });

    return service;
}

export async function getAllServices(params: ApiParams) {
    const { sort, search, filter } = params;

    const query = db
        .select(getServiceSelect())
        .from(serviceTable)
        .innerJoin(users, eq(serviceTable.createdBy, users.id))
        .innerJoin(
            serviceCategoryTable,
            eq(serviceTable.categoryId, serviceCategoryTable.id)
        );

    // Apply pagination only if limit > 0 (use limit=0 to get all results )
    if (params.limit && params.limit > 0) {
        query.limit(params.limit).offset(params.offset);
    }

    let defaultWhere = eq(serviceTable.isDeleted, false);

    // Build custom multi-field search for name, description, and category name
    const searchWhere = search?.value
        ? or(
              ilike(serviceTable.name, `%${search.value}%`),
              ilike(serviceTable.description, `%${search.value}%`),
              ilike(serviceCategoryTable.name, `%${search.value}%`)
          )
        : undefined;

    // Build filter query
    const filterWhere = buildFilterQuery({
        table: serviceTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    // Combine all where conditions with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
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
        const rawServiceUsers = await db
            .select(getServiceUsersSelect())
            .from(serviceUsersTable)
            .innerJoin(users, eq(serviceUsersTable.userId, users.id))
            .leftJoin(
                departmentUserTable,
                eq(departmentUserTable.userId, users.id)
            )
            .leftJoin(
                departmentTable,
                eq(departmentTable.id, departmentUserTable.departmentId)
            )
            .where(eq(serviceUsersTable.serviceId, service.id));

        const serviceUsers = rawServiceUsers.map((serviceUser) => ({
            ...serviceUser,
            department:
                serviceUser.department && serviceUser.department.id
                    ? serviceUser.department
                    : undefined,
        }));

        const getAgencyRate = (au: (typeof serviceUsers)[number]) => {
            const userRate =
                au.user.agencyCostPerHour !== null &&
                au.user.agencyCostPerHour !== undefined
                    ? Number(au.user.agencyCostPerHour)
                    : null;

            if (userRate !== null && userRate > 0) {
                return userRate;
            }

            const deptRate =
                au.department?.agencyRatePerHour !== null &&
                au.department?.agencyRatePerHour !== undefined
                    ? Number(au.department.agencyRatePerHour)
                    : null;

            if (deptRate !== null && deptRate > 0) {
                return deptRate;
            }

            return 0;
        };

        const getBaseRate = (au: (typeof serviceUsers)[number]) => {
            const userRate =
                au.user.baseCostPerHour !== null &&
                au.user.baseCostPerHour !== undefined
                    ? Number(au.user.baseCostPerHour)
                    : null;

            if (userRate !== null && userRate > 0) {
                return userRate;
            }

            const deptRate =
                au.department?.baseRatePerHour !== null &&
                au.department?.baseRatePerHour !== undefined
                    ? Number(au.department.baseRatePerHour)
                    : null;

            if (deptRate !== null && deptRate > 0) {
                return deptRate;
            }

            return 0;
        };

        const totalHours = (au: (typeof serviceUsers)[number]) =>
            Number(au.bHours) + Number(au.nbHours);

        const agencyCost = serviceUsers
            .reduce((acc, au) => acc + getAgencyRate(au) * totalHours(au), 0)
            .toFixed(2);

        const baseCost = serviceUsers
            .reduce((acc, au) => acc + getBaseRate(au) * totalHours(au), 0)
            .toFixed(2);

        const suggestedCost = serviceUsers
            .reduce(
                (acc, au) =>
                    acc +
                    getAgencyRate(au) * Number(au.bHours) +
                    getBaseRate(au) * Number(au.nbHours),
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
                    (Number(au.bHours) + Number(au.nbHours)),
            0
        )
        .toFixed(2);

    const baseCost = serviceUsers
        .reduce(
            (acc, au) =>
                acc +
                (au.user.baseCostPerHour ?? 0) *
                    (Number(au.bHours) + Number(au.nbHours)),
            0
        )
        .toFixed(2);

    const suggestedCost = serviceUsers
        .reduce(
            (acc, au) =>
                acc +
                ((au.user.agencyCostPerHour ?? 0) * Number(au.bHours) +
                    (au.user.baseCostPerHour ?? 0) * Number(au.nbHours)),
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
                bHours: user.bHours.toString(),
                nbHours: user.nbHours.toString(),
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
