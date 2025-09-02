import {
    buildSearchQuery,
    buildSortQuery,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import { passwordCategoryTable, users } from "@gloo-work-portal/db/schemas";
import type { NewPasswordCategory } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { CreatePasswordCategorySchema } from "@gloo-work-portal/validators/password-category";
import { count, eq } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getPassCategorySelect() {
    return {
        name: passwordCategoryTable.name,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createPasswordCategory(
    data: CreatePasswordCategorySchema & { createdBy: string }
) {
    const categoryData: NewPasswordCategory = {
        name: data.name,
        createdBy: data.createdBy,
    };

    const [category] = await db
        .insert(passwordCategoryTable)
        .values(categoryData)
        .returning({
            name: passwordCategoryTable.name,
        });

    return category;
}

export async function getAllPasswordCategories(params: ApiParams) {
    const { sort, search } = params;

    const table = passwordCategoryTable;

    const query = db
        .select(getPassCategorySelect())
        .from(table)
        .innerJoin(users, eq(table.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    const where = buildSearchQuery({
        table,
        search,
        searchColumns: ["name"],
    });

    const sortingQuery = buildSortQuery({
        table,
        sort,
        sortColumns: ["createdAt"],
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const categories = await query.where(where);

    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: count(table.name) })
        .from(table)
        .where(where);

    return {
        passwordCategories: categories,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}
