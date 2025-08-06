import { db } from "@gloo-work-portal/db/index";
import {
    asc,
    count,
    desc,
    ilike,
    type AnyColumn,
    type SQL,
    type SQLWrapper,
} from "drizzle-orm";
import { PgTable, type AnyPgColumn } from "drizzle-orm/pg-core";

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

type Search =
    | {
          by: string;
          value: string;
      }
    | undefined;

export function buildWhereQuery({
    search,
    table,
    searchColumns,
}: {
    table: PgTable;
    search: Search;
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

type Sort =
    | {
          by: string;
          value: "asc" | "desc";
      }
    | undefined;

export function buildSortingQuery({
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
