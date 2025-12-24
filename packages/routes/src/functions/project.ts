import type { Project } from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    NOTIFICATION_TYPES,
    PROJECT_STATUS,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    projectAccessTable,
    projectTable,
    taskTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewProject, NewProjectAccess } from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { ProjectAccessTypeValue } from "@gloo-work-portal/types/db";
import type {
    CreateProjectSchema,
    UpdateProjectSchema,
} from "@gloo-work-portal/validators/project";
import type { CreateProjectAccessSchema } from "@gloo-work-portal/validators/project-access";
import {
    SQL,
    and,
    count,
    countDistinct,
    eq,
    ilike,
    inArray,
    or,
    sql,
} from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = [
    "title",
    "createdAt",
    "updatedAt",
    "startDate",
    "endDate",
];
const ALLOWED_SEARCH_COLUMNS = ["title"];
const ALLOWED_FILTER_COLUMNS = ["status", "clientId", "startDate", "endDate"];

function getProjectSelect() {
    return {
        id: projectTable.id,
        description: projectTable.description,
        startDate: projectTable.startDate,
        endDate: projectTable.endDate,
        status: projectTable.status,
        title: projectTable.title,
        revenue: projectTable.revenue,
        createdBy: {
            id: users.id,
            name: users.name,
        },
        client: {
            id: clientTable.id,
            name: clientTable.organizationName ?? "Unknown",
        },
    };
}

function getProjectAccessSelect() {
    return {
        projectId: projectAccessTable.projectId,
        sHours: projectAccessTable.sHours,
        nsHours: projectAccessTable.nsHours,
        accessType: projectAccessTable.accessType,
        user: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createProject(
    data: CreateProjectSchema & { submittedBy: string }
) {
    const {
        clientId,
        endDate,
        startDate,
        title,
        description,
        status,
        revenue,
        submittedBy,
    } = data;

    const [client] = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(eq(clientTable.id, clientId));

    if (!client) {
        throw new Error("Client doesn't exist!");
    }

    let formattedEndDate: string | undefined = undefined;

    if (endDate) {
        formattedEndDate = new Date(endDate).toISOString();
    }

    const [project] = await db
        .insert(projectTable)
        .values({
            clientId,
            startDate: new Date(startDate).toISOString(),
            title,
            createdBy: submittedBy,
            endDate: formattedEndDate,
            description,
            status,
            revenue: revenue.toFixed(2),
        })
        .returning({
            id: projectTable.id,
        });

    // Notify creator about successful project creation
    await notificationService.sendToUser(submittedBy, {
        type: NOTIFICATION_TYPES.PROJECTS.PROJECT_CREATED,
        title: "Project Created Successfully",
        description: `Your project "${title}" has been created successfully`,
        link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${project.id}`,
        priority: "high",
    });

    return project;
}

export async function getAllProjectsOfClient(
    params: ApiParams,
    { clientId }: { clientId: string }
) {
    const { sort, search, filter } = params;

    let defaultWhere = and(
        eq(projectTable.clientId, clientId),
        eq(projectTable.isDeleted, false)
    );

    const query = db
        .select(getProjectSelect())
        .from(projectTable)
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .innerJoin(users, eq(projectTable.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    const where = buildSearchQuery({
        table: projectTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    const filterWhere = buildFilterQuery({
        table: projectTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    const sortingQuery = buildSortQuery({
        table: projectTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    if (where) {
        defaultWhere = and(defaultWhere, where) as SQL<unknown>;
    }

    const projects = await query.where(defaultWhere);

    const result: Project[] = [];

    for (const project of projects) {
        const team = await db
            .select(getProjectAccessSelect())
            .from(projectAccessTable)
            .innerJoin(users, eq(users.id, projectAccessTable.userId))
            .where(eq(projectAccessTable.projectId, project.id));

        result.push({ ...project, team });
    }

    const totalProjectsCount = await getTotalCount({
        table: projectTable,
        where: defaultWhere,
    });

    return {
        projects: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalProjectsCount,
        }),
    };
}

export async function getAllProjectsOfUser(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { sort, search, filter } = params;

    // Build custom multi-field search for project title and task title
    const searchWhere = search?.value
        ? or(
              ilike(projectTable.title, `%${search.value}%`),
              ilike(taskTable.title, `%${search.value}%`)
          )
        : undefined;

    const filterWhere = buildFilterQuery({
        table: projectTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    // Combine "user is creator" OR "user is team member"
    let defaultWhere = and(
        or(
            eq(projectTable.createdBy, userId),
            inArray(
                projectTable.id,
                db
                    .select({ id: projectAccessTable.projectId })
                    .from(projectAccessTable)
                    .where(eq(projectAccessTable.userId, userId))
            )
        ),
        eq(projectTable.isDeleted, false)
    );

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere);
    }

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere);
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: projectTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    const query = db
        .select(getProjectSelect())
        .from(projectTable)
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .innerJoin(users, eq(projectTable.createdBy, users.id))
        .leftJoin(taskTable, eq(taskTable.projectId, projectTable.id))
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const projects = await query;

    console.log(projects);

    const result = [];

    for (const project of projects) {
        const team = await db
            .select(getProjectAccessSelect())
            .from(projectAccessTable)
            .innerJoin(users, eq(users.id, projectAccessTable.userId))
            .where(eq(projectAccessTable.projectId, project.id));

        result.push({ ...project, team });
    }

    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: count(projectTable.id) })
        .from(projectTable)
        .leftJoin(taskTable, eq(taskTable.projectId, projectTable.id))
        .where(defaultWhere);

    return {
        projects: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getAllProjects(params: ApiParams) {
    const { sort, search, filter } = params;

    const query = db
        .select(getProjectSelect())
        .from(projectTable)
        .innerJoin(users, eq(projectTable.createdBy, users.id))
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(projectTable.isDeleted, false);

    // Build search condition without joining tasks
    let searchWhere = undefined;

    if (search?.value) {
        searchWhere = or(
            ilike(projectTable.title, `%${search.value}%`),
            inArray(
                projectTable.id,
                db
                    .select({ id: taskTable.projectId })
                    .from(taskTable)
                    .where(ilike(taskTable.title, `%${search.value}%`))
            )
        );
    }

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const filterWhere = buildFilterQuery({
        table: projectTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: projectTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const projects = await query.where(defaultWhere);

    const result = [];

    for (const project of projects) {
        const team = await db
            .select(getProjectAccessSelect())
            .from(projectAccessTable)
            .innerJoin(users, eq(users.id, projectAccessTable.userId))
            .where(eq(projectAccessTable.projectId, project.id));

        result.push({ ...project, team });
    }

    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: countDistinct(projectTable.id) })
        .from(projectTable)
        .where(defaultWhere);

    return {
        projects: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getProjectById(id: string) {
    const [project] = await db
        .select(getProjectSelect())
        .from(projectTable)
        .innerJoin(users, eq(projectTable.createdBy, users.id))
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .where(and(eq(projectTable.id, id), eq(projectTable.isDeleted, false)));

    if (!project) {
        return null;
    }

    const team = await db
        .select(getProjectAccessSelect())
        .from(projectAccessTable)
        .innerJoin(users, eq(users.id, projectAccessTable.userId))
        .where(eq(projectAccessTable.projectId, id));

    const result = { ...project, team };

    return result;
}

export async function updateProject(
    data: UpdateProjectSchema & { id: string }
) {
    const [existingProject] = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(
            and(eq(projectTable.id, data.id), eq(projectTable.isDeleted, false))
        );

    if (!existingProject) {
        throw new Error("Project not found!");
    }

    const { description, startDate, endDate, status, title, revenue } = data;

    const projectData: Partial<NewProject> = {
        description,
        title,
        status,
    };

    if (revenue !== undefined) {
        projectData.revenue = revenue.toFixed(2);
    }

    if (startDate) {
        projectData.startDate = new Date(startDate).toISOString();
    }

    if (endDate) {
        projectData.endDate = new Date(endDate).toISOString();
    }

    await db
        .update(projectTable)
        .set(projectData)
        .where(eq(projectTable.id, data.id));

    return data.id;
}

export async function updateProjectAccess(
    data: CreateProjectAccessSchema & { projectId: string }
) {
    const { items, projectId } = data;

    // Ensure project exists
    const [existingProject] = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(
            and(
                eq(projectTable.id, projectId),
                eq(projectTable.isDeleted, false)
            )
        );

    if (!existingProject) {
        throw new Error("Project not found!");
    }

    // Fetch current DB access entries
    const existingAccessList = await db
        .select({
            userId: projectAccessTable.userId,
            accessType: projectAccessTable.accessType,
            sHours: projectAccessTable.sHours,
            nsHours: projectAccessTable.nsHours,
        })
        .from(projectAccessTable)
        .where(eq(projectAccessTable.projectId, projectId));

    // Map of existing: key = userId, value = { accessType, sHours, nsHours }
    const existingMap = new Map<
        string,
        { accessType: string; sHours: number; nsHours: number }
    >();

    for (const entry of existingAccessList) {
        existingMap.set(entry.userId, {
            accessType: entry.accessType,
            sHours: parseFloat(entry.sHours ?? "0"),
            nsHours: parseFloat(entry.nsHours ?? "0"),
        });
    }

    // Decide what to do for each item
    const toUpdate: {
        userId: string;
        accessType: ProjectAccessTypeValue;
        sHours: number;
        nsHours: number;
    }[] = [];
    const toInsert: NewProjectAccess[] = [];
    const toRevoke: string[] = [];

    for (const item of items) {
        const existing = existingMap.get(item.userId);
        const normalizedSHours = Number(item.sHours) || 0;
        const normalizedNsHours = Number(item.nsHours) || 0;

        // If user should no longer have access
        if (!item.access) {
            if (existing) {
                toRevoke.push(item.userId);
            }
            continue; // Skip further processing
        }

        // If no existing access → insert
        if (!existing) {
            toInsert.push({
                userId: item.userId,
                projectId,
                accessType: item.accessType!,
                sHours: normalizedSHours.toFixed(2),
                nsHours: normalizedNsHours.toFixed(2),
            });
            continue;
        }

        // If changed → update
        const hasChanged =
            existing.accessType !== item.accessType ||
            existing.sHours !== normalizedSHours ||
            existing.nsHours !== normalizedNsHours;

        if (hasChanged) {
            toUpdate.push({
                userId: item.userId,
                accessType: item.accessType!,
                sHours: normalizedSHours,
                nsHours: normalizedNsHours,
            });
        }
    }

    // Run in a transaction
    await db.transaction(async (tx) => {
        // Bulk delete
        if (toRevoke.length > 0) {
            await tx
                .delete(projectAccessTable)
                .where(
                    and(
                        eq(projectAccessTable.projectId, projectId),
                        inArray(projectAccessTable.userId, toRevoke)
                    )
                );
        }

        // Bulk insert
        if (toInsert.length > 0) {
            await tx.insert(projectAccessTable).values(toInsert);
        }

        // Batch update (still N UPDATEs but fewer)
        for (const { userId, accessType, sHours, nsHours } of toUpdate) {
            await tx
                .update(projectAccessTable)
                .set({
                    accessType,
                    sHours: sHours.toFixed(2),
                    nsHours: nsHours.toFixed(2),
                })
                .where(
                    and(
                        eq(projectAccessTable.userId, userId),
                        eq(projectAccessTable.projectId, projectId)
                    )
                );
        }
    });

    // Get project details for notifications
    const [projectDetails] = await db
        .select({ title: projectTable.title })
        .from(projectTable)
        .where(eq(projectTable.id, projectId));

    // Notify removed team members
    if (toRevoke.length > 0 && projectDetails) {
        await notificationService.sendToUsers(toRevoke, {
            type: NOTIFICATION_TYPES.PROJECTS.TEAM_MEMBER_REMOVED,
            title: "Removed from Project",
            description: `You have been removed from project "${projectDetails.title}"`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/projects`,
            priority: "medium",
        });
    }

    // Notify newly added team members
    if (toInsert.length > 0 && projectDetails) {
        const newMemberIds = toInsert.map((item) => item.userId);
        await notificationService.sendToUsers(newMemberIds, {
            type: NOTIFICATION_TYPES.PROJECTS.TEAM_MEMBER_ADDED,
            title: "Added to Project",
            description: `You have been added to project "${projectDetails.title}"`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${projectId}`,
            priority: "high",
        });
    }

    return projectId;
}

export async function searchProjectsByName(query: string) {
    const trimmedQuery = query.trim();

    // If query is empty, return any 20 projects
    if (!trimmedQuery) {
        return await db
            .select({
                id: projectTable.id,
                title: projectTable.title,
            })
            .from(projectTable)
            .where(
                and(
                    eq(projectTable.status, PROJECT_STATUS.ACTIVE),
                    eq(projectTable.isDeleted, false)
                )
            )
            .orderBy(projectTable.createdAt)
            .limit(20);
    }

    const tsQuery = trimmedQuery.toLowerCase() + ":*";

    const projects = await db
        .select({
            id: projectTable.id,
            title: projectTable.title,
        })
        .from(projectTable)
        .where(
            sql`
              to_tsvector('english', ${projectTable.title}) 
              @@ to_tsquery('english', ${tsQuery})
              OR ${projectTable.title} ILIKE ${"%" + trimmedQuery + "%"}
            `
        )
        .limit(6);

    return projects;
}

export async function deleteProject(id: string) {
    const [existingProject] = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(eq(projectTable.id, id));

    if (!existingProject) {
        throw new Error("Project not found!");
    }

    await db
        .update(projectTable)
        .set({ isDeleted: true })
        .where(eq(projectTable.id, id));

    return id;
}
