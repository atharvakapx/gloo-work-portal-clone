import { db } from "@gloo-work-portal/db";
import {
    type Filter,
    type Search,
    type Sort,
} from "@gloo-work-portal/types/api";
import {
    and,
    asc,
    between,
    count,
    desc,
    eq,
    gt,
    gte,
    ilike,
    inArray,
    like,
    lt,
    lte,
    ne,
    notInArray,
    or,
    type AnyColumn,
    type SQL,
    type SQLWrapper,
} from "drizzle-orm";
import {
    PgDate,
    PgTable,
    PgTimestamp,
    type AnyPgColumn,
} from "drizzle-orm/pg-core";

export async function getTotalCount({
    table,
    where,
}: {
    table: PgTable & { id: SQLWrapper };
    where?: SQL<unknown>;
}) {
    const query = db.select({ totalCount: count(table.id) }).from(table);

    if (where) {
        query.where(where);
    }

    const [{ totalCount }] = await query;

    return totalCount;
}

export function buildSearchQuery({
    search,
    table,
    searchColumns,
}: {
    table: PgTable;
    search?: Search;
    searchColumns: string[];
}) {
    if (
        search?.by &&
        search?.value &&
        searchColumns.includes(search.by as (typeof searchColumns)[number])
    ) {
        const column = table[search.by as keyof typeof table] as AnyPgColumn;

        return ilike(column, `%${search.value}%`);
    } else {
        return undefined;
    }
}

export function buildSortQuery({
    sort,
    table,
    sortColumns,
}: {
    table: PgTable;
    sort: Sort;
    sortColumns: string[];
}) {
    if (
        sort?.by &&
        sort?.value &&
        sortColumns.includes(sort.by as (typeof sortColumns)[number])
    ) {
        const sortBy = table[sort.by as keyof typeof table] as AnyColumn;

        return sort.value === "asc" ? asc(sortBy) : desc(sortBy);
    } else {
        return undefined;
    }
}

export function buildFilterQuery({
    filter,
    table,
    filterColumns,
}: {
    table: PgTable;
    filter?: Filter;
    filterColumns: string[];
}): SQL<unknown> | undefined {
    if (!filter || !filter.conditions || filter.conditions.length === 0) {
        return undefined;
    }

    const conditions: SQL<unknown>[] = [];

    for (const condition of filter.conditions) {
        // Validate that the field is in the allowed columns
        if (!filterColumns.includes(condition.field)) {
            continue;
        }

        const column = table[
            condition.field as keyof typeof table
        ] as AnyPgColumn;

        // Helper function to convert string dates to Date objects for timestamp columns
        const normalizeValue = (value: unknown): unknown => {
            // Check if the column is a timestamp or date column and value is a string
            if (
                typeof value === "string" &&
                (column instanceof PgTimestamp || column instanceof PgDate)
            ) {
                // Try to parse as ISO date string
                const date = new Date(value);
                if (!isNaN(date.getTime())) {
                    return date;
                }
            }
            return value;
        };

        let sqlCondition: SQL<unknown> | undefined;

        switch (condition.operator) {
            case "eq":
                sqlCondition = eq(
                    column,
                    normalizeValue(condition.value) as
                        | string
                        | number
                        | boolean
                        | Date
                );
                break;
            case "ne":
                sqlCondition = ne(
                    column,
                    normalizeValue(condition.value) as
                        | string
                        | number
                        | boolean
                        | Date
                );
                break;
            case "gt":
                sqlCondition = gt(
                    column,
                    normalizeValue(condition.value) as string | number | Date
                );
                break;
            case "gte":
                sqlCondition = gte(
                    column,
                    normalizeValue(condition.value) as string | number | Date
                );
                break;
            case "lt":
                sqlCondition = lt(
                    column,
                    normalizeValue(condition.value) as string | number | Date
                );
                break;
            case "lte":
                sqlCondition = lte(
                    column,
                    normalizeValue(condition.value) as string | number | Date
                );
                break;
            case "between": {
                const values = condition.value as (string | number)[];
                if (Array.isArray(values) && values.length === 2) {
                    sqlCondition = between(
                        column,
                        normalizeValue(values[0]) as string | number | Date,
                        normalizeValue(values[1]) as string | number | Date
                    );
                }
                break;
            }
            case "in": {
                const values = condition.value as (string | number)[];
                if (Array.isArray(values) && values.length > 0) {
                    const normalizedValues = values.map((v) =>
                        normalizeValue(v)
                    ) as (string | number | Date)[];
                    sqlCondition = inArray(column, normalizedValues);
                }
                break;
            }
            case "notIn": {
                const values = condition.value as (string | number)[];
                if (Array.isArray(values) && values.length > 0) {
                    const normalizedValues = values.map((v) =>
                        normalizeValue(v)
                    ) as (string | number | Date)[];
                    sqlCondition = notInArray(column, normalizedValues);
                }
                break;
            }
            case "like":
                sqlCondition = like(column, condition.value as string);
                break;
            case "ilike":
                sqlCondition = ilike(column, condition.value as string);
                break;
        }

        if (sqlCondition) {
            conditions.push(sqlCondition);
        }
    }

    if (conditions.length === 0) {
        return undefined;
    }

    // Combine conditions with AND or OR logic
    const logic = filter.logic || "and";
    return logic === "and" ? and(...conditions) : or(...conditions);
}
