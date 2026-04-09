import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    taskTemplateCategoryTable,
    taskTemplateTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewTaskTemplateCategory } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateTaskTemplateCategorySchema,
    UpdateTaskTemplateCategorySchema,
} from "@gloo-work-portal/validators/task-template-category";
import { SQL, and, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getTaskTemplateCategorySelect() {
    return {
        id: taskTemplateCategoryTable.id,
        name: taskTemplateCategoryTable.name,
        description: taskTemplateCategoryTable.description,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createTaskTemplateCategory(
    data: CreateTaskTemplateCategorySchema & { createdBy: string }
) {
    const categoryData: NewTaskTemplateCategory = {
        name: data.name,
        description: data.description,
        createdBy: data.createdBy,
    };

    const [category] = await db
        .insert(taskTemplateCategoryTable)
        .values(categoryData)
        .returning({
            id: taskTemplateCategoryTable.id,
        });

    return category;
}

export async function getAllTaskTemplateCategories(params: ApiParams) {
    const { sort, search } = params;

    const table = taskTemplateCategoryTable;

    const query = db
        .select(getTaskTemplateCategorySelect())
        .from(table)
        .innerJoin(users, eq(table.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(taskTemplateCategoryTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table,
        search,
        searchColumns: ["name"],
    });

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
        taskTemplateCategories: categories,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function updateTaskTemplateCategory(
    data: UpdateTaskTemplateCategorySchema & { id: string }
) {
    const [existingCategory] = await db
        .select({ id: taskTemplateCategoryTable.id })
        .from(taskTemplateCategoryTable)
        .where(
            and(
                eq(taskTemplateCategoryTable.id, data.id),
                eq(taskTemplateCategoryTable.isDeleted, false)
            )
        );

    if (!existingCategory) {
        throw new Error("Task template category not found!");
    }

    const updateData: Partial<NewTaskTemplateCategory> = {};

    if (data.name !== undefined) {
        updateData.name = data.name;
    }

    if (data.description !== undefined) {
        updateData.description = data.description;
    }

    if (Object.keys(updateData).length > 0) {
        await db
            .update(taskTemplateCategoryTable)
            .set(updateData)
            .where(eq(taskTemplateCategoryTable.id, data.id));
    }

    return { id: data.id };
}

export async function deleteTaskTemplateCategory(id: string) {
    const [existingCategory] = await db
        .select({ id: taskTemplateCategoryTable.id })
        .from(taskTemplateCategoryTable)
        .where(
            and(
                eq(taskTemplateCategoryTable.id, id),
                eq(taskTemplateCategoryTable.isDeleted, false)
            )
        );

    if (!existingCategory) {
        throw new Error("Task template category not found!");
    }

    // Reject if active templates still reference this category
    const [activeTemplate] = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(
            and(
                eq(taskTemplateTable.categoryId, id),
                eq(taskTemplateTable.isDeleted, false)
            )
        )
        .limit(1);

    if (activeTemplate) {
        throw new Error(
            "Cannot delete category with active templates. Remove or reassign templates first."
        );
    }

    await db
        .update(taskTemplateCategoryTable)
        .set({ isDeleted: true })
        .where(eq(taskTemplateCategoryTable.id, id));

    return { id };
}

export async function searchTaskTemplateCategoriesByName(query: string) {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
        return await db
            .select({
                id: taskTemplateCategoryTable.id,
                name: taskTemplateCategoryTable.name,
            })
            .from(taskTemplateCategoryTable)
            .where(eq(taskTemplateCategoryTable.isDeleted, false))
            .orderBy(taskTemplateCategoryTable.name)
            .limit(20);
    }

    return await db
        .select({
            id: taskTemplateCategoryTable.id,
            name: taskTemplateCategoryTable.name,
        })
        .from(taskTemplateCategoryTable)
        .where(
            and(
                eq(taskTemplateCategoryTable.isDeleted, false),
                sql`(
                    to_tsvector('english', ${taskTemplateCategoryTable.name})
                    @@ plainto_tsquery('english', ${trimmedQuery})
                    OR ${taskTemplateCategoryTable.name} ILIKE ${"%" + trimmedQuery + "%"}
                )`
            )
        )
        .limit(20);
}
