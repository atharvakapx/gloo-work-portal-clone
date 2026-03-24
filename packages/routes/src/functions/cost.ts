import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    COST_TYPES,
    EXCLUDED_COST_DEPARTMENTS,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    costTable,
    departmentTable,
    departmentUserTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewCost } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateCostSchema,
    UpdateCostSchema,
} from "@gloo-work-portal/validators/cost";
import { SQL, and, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "createdAt", "type"];
const ALLOWED_SEARCH_COLUMNS = ["name"];
// const ALLOWED_FILTER_COLUMNS = ["type", "name"];

function getCostSelect() {
    return {
        id: costTable.id,
        name: costTable.name,
        type: costTable.type,
        cost: costTable.cost,
        isTotal: costTable.isTotal,
        totalCost: costTable.totalCost,
        usersCount: costTable.usersCount,
        renewalDate: costTable.renewalDate,
        renewalType: costTable.renewalType,
        endDate: costTable.endDate,
        isOngoing: costTable.isOngoing,
        description: costTable.description,
        createdBy: { name: users.name, id: users.id },
    };
}

export async function createCost(
    data: CreateCostSchema & { submittedBy: string }
) {
    const costData: NewCost = {
        cost: data.amount.toFixed(2),
        isTotal: data.isTotal,
        renewalDate: data.renewalDate,
        renewalType: data.renewalType,
        type: data.type,
        createdBy: data.submittedBy,
        name: data.name,
        description: data.description,
        endDate: data.endDate,
        isOngoing: data.isOngoing ?? true,
    };

    // Enforce: fixed costs must not have renewal type
    if (data.type === COST_TYPES.FIXED) {
        costData.renewalType = null;
        costData.isOngoing = true;
        costData.endDate = null;
    }

    if (data.isTotal) {
        costData.totalCost = data.amount.toFixed(2);
    } else {
        const [{ usersCount }] = await db
            .select({
                usersCount: sql<number>`COUNT(DISTINCT ${users.id}) FILTER (WHERE NOT EXISTS (
                        SELECT 1 FROM ${departmentUserTable}
                        INNER JOIN ${departmentTable} ON ${departmentTable.id} = ${departmentUserTable.departmentId}
                        WHERE ${departmentUserTable.userId} = ${users.id}
                        AND ${departmentTable.name} = ${EXCLUDED_COST_DEPARTMENTS.EXTERNAL_VENDOR}
                    ))`,
            })
            .from(users)
            .where(eq(users.isDeleted, false));

        costData.usersCount = usersCount;
        costData.totalCost = (data.amount * usersCount).toFixed(2);
    }

    const [cost] = await db.insert(costTable).values(costData).returning({
        id: costTable.id,
    });

    return cost;
}

export async function getAllCosts(params: ApiParams) {
    const { sort, search } = params;

    const searchWhere = buildSearchQuery({
        table: costTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // const filterWhere = buildFilterQuery({
    //     table: costTable,
    //     filter,
    //     filterColumns: ALLOWED_FILTER_COLUMNS,
    // });

    let defaultWhere = eq(costTable.isDeleted, false);

    // If there's a search where, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    // If there's a filter where, combine with AND
    // if (filterWhere) {
    //     defaultWhere = and(defaultWhere, filterWhere);
    // }

    const sortingQuery = buildSortQuery({
        table: costTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    const query = db
        .select(getCostSelect())
        .from(costTable)
        .innerJoin(users, eq(costTable.createdBy, users.id))
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const costs = await query;

    const totalItemsCount = await getTotalCount({
        table: costTable,
        where: defaultWhere,
    });

    return {
        costs,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getCostById(id: string) {
    const [cost] = await db
        .select(getCostSelect())
        .from(costTable)
        .innerJoin(users, eq(costTable.createdBy, users.id))
        .where(and(eq(costTable.id, id), eq(costTable.isDeleted, false)));

    return cost;
}

export async function updateCost(data: UpdateCostSchema & { id: string }) {
    const [existingCost] = await db
        .select({
            id: costTable.id,
            cost: costTable.cost,
            isTotal: costTable.isTotal,
            type: costTable.type,
        })
        .from(costTable)
        .where(and(eq(costTable.id, data.id), eq(costTable.isDeleted, false)));

    if (!existingCost) {
        throw new Error("Cost not found!");
    }

    const {
        name,
        amount,
        isTotal,
        renewalDate,
        renewalType,
        type,
        description,
        endDate,
        isOngoing,
    } = data;

    const costData: Partial<NewCost> = {};

    if (type) costData.type = type;

    if (name) costData.name = name;

    if (description) costData.description = description;

    if (renewalDate !== undefined) costData.renewalDate = renewalDate;

    if (renewalType !== undefined) costData.renewalType = renewalType;

    if (endDate !== undefined) costData.endDate = endDate;

    if (isOngoing !== undefined) costData.isOngoing = isOngoing;

    // Enforce: fixed costs must not have renewal type
    const effectiveType = type ?? existingCost.type;
    if (effectiveType === COST_TYPES.FIXED) {
        costData.renewalType = null;
        costData.isOngoing = true;
        costData.endDate = null;
    }

    if (isTotal !== undefined || amount) {
        costData.isTotal = isTotal ?? existingCost.isTotal;
        costData.cost = amount ? amount.toFixed(2) : existingCost.cost;

        if (costData.isTotal) {
            costData.totalCost = costData.cost;
        } else {
            const [{ usersCount }] = await db
                .select({
                    usersCount: sql<number>`COUNT(DISTINCT ${users.id}) FILTER (WHERE NOT EXISTS (
                            SELECT 1 FROM ${departmentUserTable}
                            INNER JOIN ${departmentTable} ON ${departmentTable.id} = ${departmentUserTable.departmentId}
                            WHERE ${departmentUserTable.userId} = ${users.id}
                            AND ${departmentTable.name} = ${EXCLUDED_COST_DEPARTMENTS.EXTERNAL_VENDOR}
                        ))`,
                })
                .from(users)
                .where(eq(users.isDeleted, false));

            costData.usersCount = usersCount;
            costData.totalCost = (Number(costData.cost) * usersCount).toFixed(
                2
            );
        }
    }

    await db.update(costTable).set(costData).where(eq(costTable.id, data.id));

    return data.id;
}

export async function deleteCost(id: string) {
    const [existingCost] = await db
        .select({ id: costTable.id })
        .from(costTable)
        .where(and(eq(costTable.id, id), eq(costTable.isDeleted, false)));

    if (!existingCost) {
        throw new Error("Cost not found!");
    }

    await db
        .update(costTable)
        .set({ isDeleted: true })
        .where(eq(costTable.id, id));

    return id;
}
