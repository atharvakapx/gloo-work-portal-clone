import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import { serviceCategoryTable, users } from "@gloo-work-portal/db/schemas";
import type { NewServiceCategory } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { CreateServiceCategorySchema } from "@gloo-work-portal/validators/service-category";
import { SQL, and, eq } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getServiceCategorySelect() {
    return {
        id: serviceCategoryTable.id,
        name: serviceCategoryTable.name,
        description: serviceCategoryTable.description,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createServiceCategory(
    data: CreateServiceCategorySchema & { createdBy: string }
) {
    const categoryData: NewServiceCategory = {
        name: data.name,
        description: data.description,
        createdBy: data.createdBy,
    };

    const [category] = await db
        .insert(serviceCategoryTable)
        .values(categoryData)
        .returning({
            id: serviceCategoryTable.id,
        });

    return category;
}

export async function getAllServiceCategories(params: ApiParams) {
    const { sort, search } = params;

    const table = serviceCategoryTable;

    const query = db
        .select(getServiceCategorySelect())
        .from(table)
        .innerJoin(users, eq(table.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(serviceCategoryTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table,
        search,
        searchColumns: ["name"],
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table,
        sort,
        sortColumns: ["createdAt", "name"],
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const categories = await query.where(defaultWhere);

    const totalItemsCount = await getTotalCount({
        table,
        where: defaultWhere,
    });

    return {
        serviceCategories: categories,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function deleteServiceCategory(id: string) {
    const [existingCategory] = await db
        .select({ id: serviceCategoryTable.id })
        .from(serviceCategoryTable)
        .where(eq(serviceCategoryTable.id, id));

    if (!existingCategory) {
        throw new Error("Service category not found!");
    }

    await db
        .update(serviceCategoryTable)
        .set({ isDeleted: true })
        .where(eq(serviceCategoryTable.id, id));

    return id;
}
