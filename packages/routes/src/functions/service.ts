import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    serviceCategoryTable,
    serviceTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewService } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateServiceSchema,
    UpdateServiceSchema,
} from "@gloo-work-portal/validators/service";
import { SQL, and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name"];

function getServiceSelect() {
    return {
        id: serviceTable.id,
        name: serviceTable.name,
        description: serviceTable.description,
        agencyCost: serviceTable.agencyCost,
        baseCost: serviceTable.baseCost,
        sHours: serviceTable.sHours,
        nsHours: serviceTable.nsHours,

        assignedTo: {
            id: alias(users, "assigned_to").id,
            name: alias(users, "assigned_to").name,
        },
        createdBy: {
            id: alias(users, "created_by").id,
            name: alias(users, "created_by").name,
        },
        category: {
            id: serviceCategoryTable.id,
            name: serviceCategoryTable.name,
        },
    };
}

export async function createService(
    data: CreateServiceSchema & { createdBy: string }
) {
    const {
        name,
        description,
        sHours,
        nsHours,
        assignedTo,
        createdBy,
        categoryId,
    } = data;

    const [category] = await db
        .select({ id: serviceCategoryTable.id })
        .from(serviceCategoryTable)
        .where(eq(serviceCategoryTable.id, categoryId));

    if (!category) {
        throw new Error("Service category not found!");
    }

    const [user] = await db
        .select({
            id: users.id,
            baseCostPerHour: users.baseCostPerHour,
            agencyCostPerHour: users.agencyCostPerHour,
        })
        .from(users)
        .where(eq(users.id, assignedTo));

    if (!user) {
        throw new Error("User not found!");
    }

    const baseCost = user.baseCostPerHour
        ? (user.baseCostPerHour * sHours).toFixed(2)
        : undefined;

    const agencyCost = user.agencyCostPerHour
        ? (user.agencyCostPerHour * nsHours).toFixed(2)
        : undefined;

    const [service] = await db
        .insert(serviceTable)
        .values({
            name,
            description,
            baseCost,
            agencyCost,
            sHours: sHours.toString(),
            nsHours: nsHours.toString(),
            assignedTo,
            createdBy,
            categoryId,
        })
        .returning({
            id: serviceTable.id,
        });

    return service;
}

export async function getAllServices(params: ApiParams) {
    const { sort, search } = params;

    const assignToTable = alias(users, "assigned_to");
    const createdByTable = alias(users, "created_by");

    const query = db
        .select(getServiceSelect())
        .from(serviceTable)
        .innerJoin(
            createdByTable,
            eq(serviceTable.createdBy, createdByTable.id)
        )
        .innerJoin(assignToTable, eq(serviceTable.assignedTo, assignToTable.id))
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

    return {
        services,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getServiceById(id: string) {
    const assignToTable = alias(users, "assigned_to");
    const createdByTable = alias(users, "created_by");

    const [service] = await db
        .select(getServiceSelect())
        .from(serviceTable)
        .innerJoin(
            createdByTable,
            eq(serviceTable.createdBy, createdByTable.id)
        )
        .innerJoin(assignToTable, eq(serviceTable.assignedTo, assignToTable.id))
        .innerJoin(
            serviceCategoryTable,
            eq(serviceTable.categoryId, serviceCategoryTable.id)
        )
        .where(and(eq(serviceTable.id, id), eq(serviceTable.isDeleted, false)));

    if (!service) {
        return null;
    }

    return service;
}

export async function updateService(
    data: UpdateServiceSchema & { id: string }
) {
    const [existingService] = await db
        .select({
            id: serviceTable.id,
            assignedTo: serviceTable.assignedTo,
            nsHours: serviceTable.nsHours,
            sHours: serviceTable.sHours,
        })
        .from(serviceTable)
        .where(
            and(eq(serviceTable.id, data.id), eq(serviceTable.isDeleted, false))
        );

    if (!existingService) {
        throw new Error("Service not found!");
    }

    const { description, name, categoryId, assignedTo, nsHours, sHours } = data;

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

    if (assignedTo || nsHours || sHours) {
        const [user] = await db
            .select({
                id: users.id,
                baseCostPerHour: users.baseCostPerHour,
                agencyCostPerHour: users.agencyCostPerHour,
            })
            .from(users)
            .where(eq(users.id, assignedTo ?? existingService.assignedTo));

        if (!user) {
            throw new Error("User not found!");
        }

        const baseCost = user.baseCostPerHour
            ? (
                  user.baseCostPerHour *
                  (sHours ?? Number(existingService.sHours))
              ).toFixed(2)
            : undefined;

        const agencyCost = user.agencyCostPerHour
            ? (
                  user.agencyCostPerHour *
                  (nsHours ?? Number(existingService.nsHours))
              ).toFixed(2)
            : undefined;

        serviceData.assignedTo = user.id;
        serviceData.baseCost = baseCost;
        serviceData.agencyCost = agencyCost;
    }

    await db
        .update(serviceTable)
        .set(serviceData)
        .where(eq(serviceTable.id, data.id));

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
