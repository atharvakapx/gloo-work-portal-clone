import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import { departmentTable, users } from "@gloo-work-portal/db/schemas";
import type { NewDepartment } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateDepartmentSchema,
    UpdateDepartmentSchema,
} from "@gloo-work-portal/validators/department";
import { SQL, and, eq } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name"];

function getDepartmentSelect() {
    return {
        id: departmentTable.id,
        name: departmentTable.name,
        description: departmentTable.description,
        agencyRatePerHour: departmentTable.agencyRatePerHour,
        baseRatePerHour: departmentTable.baseRatePerHour,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createDepartment(
    data: CreateDepartmentSchema & { submittedBy: string }
) {
    const departmentData: NewDepartment = {
        createdBy: data.submittedBy,
        name: data.name,
        description: data.description,
        baseRatePerHour: data.baseRatePerHour,
        agencyRatePerHour: data.agencyRatePerHour,
    };

    const [department] = await db
        .insert(departmentTable)
        .values(departmentData)
        .returning({
            id: departmentTable.id,
        });

    return department;
}

export async function listDepartmentOptions() {
    return db
        .select({
            id: departmentTable.id,
            name: departmentTable.name,
        })
        .from(departmentTable)
        .where(eq(departmentTable.isDeleted, false))
        .orderBy(departmentTable.name);
}

export async function getAllDepartments(params: ApiParams) {
    const { sort, search } = params;

    const query = db
        .select(getDepartmentSelect())
        .from(departmentTable)
        .innerJoin(users, eq(departmentTable.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(departmentTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: departmentTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: departmentTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const departments = await query.where(defaultWhere);

    const totalItemsCount = await getTotalCount({
        table: departmentTable,
        where: defaultWhere,
    });

    return {
        departments,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getDepartmentById(id: string) {
    const [department] = await db
        .select(getDepartmentSelect())
        .from(departmentTable)
        .innerJoin(users, eq(departmentTable.createdBy, users.id))
        .where(
            and(
                eq(departmentTable.id, id),
                eq(departmentTable.isDeleted, false)
            )
        );

    return department;
}

export async function updateDepartment(
    data: UpdateDepartmentSchema & { id: string }
) {
    // Check if department exists
    const [existingDepartment] = await db
        .select({ id: departmentTable.id })
        .from(departmentTable)
        .where(
            and(
                eq(departmentTable.id, data.id),
                eq(departmentTable.isDeleted, false)
            )
        );

    if (!existingDepartment) {
        throw new Error("Department not found!");
    }

    const departmentData: Partial<NewDepartment> = {};

    if (data.name) departmentData.name = data.name;

    if (data.description) departmentData.description = data.description;

    if (data.agencyRatePerHour)
        departmentData.agencyRatePerHour = data.agencyRatePerHour;

    if (data.baseRatePerHour)
        departmentData.baseRatePerHour = data.baseRatePerHour;

    // If no updatable fields are provided, skip DB write
    if (Object.keys(departmentData).length === 0) {
        throw new Error("No valid fields to update.");
    }

    await db
        .update(departmentTable)
        .set(departmentData)
        .where(eq(departmentTable.id, data.id));

    return data.id;
}

export async function deleteDepartment(id: string) {
    // Check if department exists
    const [existingDepartment] = await db
        .select({ id: departmentTable.id })
        .from(departmentTable)
        .where(eq(departmentTable.id, id));

    if (!existingDepartment) {
        throw new Error("Department not found!");
    }

    await db
        .update(departmentTable)
        .set({ isDeleted: true })
        .where(eq(departmentTable.id, id));

    return id;
}
