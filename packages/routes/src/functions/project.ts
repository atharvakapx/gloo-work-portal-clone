import type {
    Project,
    ProjectAccess,
    ProjectAccessDepartment,
    ProjectInvoice,
} from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    NOTIFICATION_TYPES,
    PROJECT_STATUS,
    TASK_STATUS,
    UPLOAD_STATUSES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    departmentTable,
    projectAccessDepartmentTable,
    projectAccessTable,
    projectInvoiceTable,
    projectTable,
    taskAssigneeTable,
    taskTable,
    timeEntryTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewProject,
    NewProjectAccess,
    NewProjectAccessDepartment,
} from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/notifications";
import { storage } from "@gloo-work-portal/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    InvoiceStatusValue,
    ProjectAccessTypeValue,
} from "@gloo-work-portal/types/db";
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
    isNull,
    or,
    sql,
    sum,
} from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";
import {
    billableHoursCase,
    nonBillableHoursCase,
} from "../utils/sql-fragments";

const ALLOWED_SORT_COLUMNS = [
    "title",
    "createdAt",
    "updatedAt",
    "startDate",
    "endDate",
];
const ALLOWED_SEARCH_COLUMNS = ["title"];
const ALLOWED_FILTER_COLUMNS = [
    "status",
    "type",
    "clientId",
    "startDate",
    "endDate",
];

function getProjectSelect() {
    return {
        id: projectTable.id,
        description: projectTable.description,
        startDate: projectTable.startDate,
        endDate: projectTable.endDate,
        status: projectTable.status,
        type: projectTable.type,
        title: projectTable.title,
        additionalLinks: projectTable.additionalLinks,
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
        bHours: projectAccessTable.bHours,
        nbHours: projectAccessTable.nbHours,
        accessType: projectAccessTable.accessType,
        user: {
            id: users.id,
            name: users.name,
        },
    };
}

function getProjectAccessDepartmentSelect() {
    return {
        projectId: projectAccessDepartmentTable.projectId,
        bHours: projectAccessDepartmentTable.bHours,
        nbHours: projectAccessDepartmentTable.nbHours,
        department: {
            id: departmentTable.id,
            name: departmentTable.name,
        },
    };
}

async function fetchProjectTeamDepartments(projectId: string) {
    return db
        .select(getProjectAccessDepartmentSelect())
        .from(projectAccessDepartmentTable)
        .innerJoin(
            departmentTable,
            eq(departmentTable.id, projectAccessDepartmentTable.departmentId)
        )
        .where(eq(projectAccessDepartmentTable.projectId, projectId));
}

async function fetchProjectTeamsByProjectIds(
    projectIds: string[]
): Promise<Map<string, ProjectAccess[]>> {
    const map = new Map<string, ProjectAccess[]>();
    if (projectIds.length === 0) return map;

    const rows = await db
        .select(getProjectAccessSelect())
        .from(projectAccessTable)
        .innerJoin(users, eq(users.id, projectAccessTable.userId))
        .where(inArray(projectAccessTable.projectId, projectIds));

    for (const row of rows) {
        const arr = map.get(row.projectId);
        if (arr) arr.push(row);
        else map.set(row.projectId, [row]);
    }
    return map;
}

async function fetchProjectTeamDepartmentsByProjectIds(
    projectIds: string[]
): Promise<Map<string, ProjectAccessDepartment[]>> {
    const map = new Map<string, ProjectAccessDepartment[]>();
    if (projectIds.length === 0) return map;

    const rows = await db
        .select(getProjectAccessDepartmentSelect())
        .from(projectAccessDepartmentTable)
        .innerJoin(
            departmentTable,
            eq(departmentTable.id, projectAccessDepartmentTable.departmentId)
        )
        .where(inArray(projectAccessDepartmentTable.projectId, projectIds));

    for (const row of rows) {
        const arr = map.get(row.projectId);
        if (arr) arr.push(row);
        else map.set(row.projectId, [row]);
    }
    return map;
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
        type,
        submittedBy,
        invoices,
        additionalLinks,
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

    const project = await db.transaction(async (tx) => {
        const [newProject] = await tx
            .insert(projectTable)
            .values({
                clientId,
                startDate: new Date(startDate).toISOString(),
                title,
                createdBy: submittedBy,
                endDate: formattedEndDate,
                description,
                status,
                type,
                additionalLinks: additionalLinks ?? [],
            })
            .returning({
                id: projectTable.id,
            });

        // Insert invoices if any
        if (invoices && invoices.length > 0) {
            for (const invoice of invoices) {
                await tx.insert(projectInvoiceTable).values({
                    projectId: newProject.id,
                    invoiceDate: invoice.invoiceDate,
                    amount: invoice.amount.toFixed(2),
                    fileId: invoice.fileId || null,
                    status: invoice.status,
                });

                // Update file status to UPLOADED if fileId is provided
                if (invoice.fileId) {
                    await tx
                        .update(uploadTable)
                        .set({ status: UPLOAD_STATUSES.UPLOADED })
                        .where(eq(uploadTable.id, invoice.fileId));
                }
            }
        }

        return newProject;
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

    const projectIds = projects.map((p) => p.id);
    const [teamMap, teamDepartmentMap] = await Promise.all([
        fetchProjectTeamsByProjectIds(projectIds),
        fetchProjectTeamDepartmentsByProjectIds(projectIds),
    ]);

    for (const project of projects) {
        result.push({
            ...project,
            team: teamMap.get(project.id) ?? [],
            teamDepartments: teamDepartmentMap.get(project.id) ?? [],
        });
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

    const result = [];

    const projectIds = projects.map((p) => p.id);
    const [teamMap, teamDepartmentMap] = await Promise.all([
        fetchProjectTeamsByProjectIds(projectIds),
        fetchProjectTeamDepartmentsByProjectIds(projectIds),
    ]);

    for (const project of projects) {
        result.push({
            ...project,
            team: teamMap.get(project.id) ?? [],
            teamDepartments: teamDepartmentMap.get(project.id) ?? [],
        });
    }

    const countResult = await db
        .select({ totalItemsCount: count(projectTable.id) })
        .from(projectTable)
        .leftJoin(taskTable, eq(taskTable.projectId, projectTable.id))
        .where(defaultWhere);

    const totalItemsCount = countResult[0]?.totalItemsCount ?? 0;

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

    const projectIds = projects.map((p) => p.id);
    const [teamMap, teamDepartmentMap] = await Promise.all([
        fetchProjectTeamsByProjectIds(projectIds),
        fetchProjectTeamDepartmentsByProjectIds(projectIds),
    ]);

    for (const project of projects) {
        result.push({
            ...project,
            team: teamMap.get(project.id) ?? [],
            teamDepartments: teamDepartmentMap.get(project.id) ?? [],
        });
    }

    const countResult = await db
        .select({ totalItemsCount: countDistinct(projectTable.id) })
        .from(projectTable)
        .where(defaultWhere);

    const totalItemsCount = countResult[0]?.totalItemsCount ?? 0;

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

    // Fetch invoices with file information
    const invoiceRows = await db
        .select({
            id: projectInvoiceTable.id,
            projectId: projectInvoiceTable.projectId,
            invoiceDate: projectInvoiceTable.invoiceDate,
            amount: projectInvoiceTable.amount,
            status: projectInvoiceTable.status,
            fileId: projectInvoiceTable.fileId,
            fileKey: uploadTable.key,
        })
        .from(projectInvoiceTable)
        .leftJoin(uploadTable, eq(projectInvoiceTable.fileId, uploadTable.id))
        .where(eq(projectInvoiceTable.projectId, id));

    const invoices: ProjectInvoice[] = await Promise.all(
        invoiceRows.map(async (invoice) => ({
            id: invoice.id,
            projectId: invoice.projectId,
            invoiceDate: invoice.invoiceDate,
            amount: invoice.amount,
            status: invoice.status as InvoiceStatusValue,
            file:
                invoice.fileId && invoice.fileKey
                    ? {
                          id: invoice.fileId,
                          url: await storage.getFileUrl({
                              key: invoice.fileKey,
                              isPublic: false,
                          }),
                      }
                    : null,
        }))
    );

    const teamDepartments = await fetchProjectTeamDepartments(id);

    const result = { ...project, team, teamDepartments, invoices };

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

    const {
        description,
        startDate,
        endDate,
        status,
        title,
        type,
        invoices,
        additionalLinks,
        clientId,
    } = data;

    if (clientId) {
        const [client] = await db
            .select({ id: clientTable.id })
            .from(clientTable)
            .where(eq(clientTable.id, clientId));

        if (!client) {
            throw new Error("Client doesn't exist!");
        }
    }

    const projectData: Partial<NewProject> = {
        description,
        title,
        status,
    };

    if (clientId) {
        projectData.clientId = clientId;
    }

    if (additionalLinks !== undefined) {
        projectData.additionalLinks = additionalLinks;
    }

    if (type) {
        projectData.type = type;
    }

    if (startDate) {
        projectData.startDate = new Date(startDate).toISOString();
    }

    if (endDate === null) {
        projectData.endDate = null;
    } else if (endDate) {
        projectData.endDate = new Date(endDate).toISOString();
    }

    await db.transaction(async (tx) => {
        // Update project data
        await tx
            .update(projectTable)
            .set(projectData)
            .where(eq(projectTable.id, data.id));

        // Handle invoices if provided
        if (invoices !== undefined) {
            // Get existing invoices
            const existingInvoices = await tx
                .select({ id: projectInvoiceTable.id })
                .from(projectInvoiceTable)
                .where(eq(projectInvoiceTable.projectId, data.id));

            const existingIds = new Set(existingInvoices.map((i) => i.id));
            const incomingIds = new Set(
                invoices.filter((i) => i.id).map((i) => i.id!)
            );

            // Delete invoices that are no longer present
            for (const existing of existingInvoices) {
                if (!incomingIds.has(existing.id)) {
                    await tx
                        .delete(projectInvoiceTable)
                        .where(eq(projectInvoiceTable.id, existing.id));
                }
            }

            // Insert or update invoices
            for (const invoice of invoices) {
                if (invoice.id && existingIds.has(invoice.id)) {
                    // Update existing invoice
                    await tx
                        .update(projectInvoiceTable)
                        .set({
                            invoiceDate: invoice.invoiceDate,
                            amount: invoice.amount.toFixed(2),
                            fileId: invoice.fileId || null,
                            status: invoice.status,
                        })
                        .where(eq(projectInvoiceTable.id, invoice.id));
                } else {
                    // Insert new invoice
                    await tx.insert(projectInvoiceTable).values({
                        projectId: data.id,
                        invoiceDate: invoice.invoiceDate,
                        amount: invoice.amount.toFixed(2),
                        fileId: invoice.fileId || null,
                        status: invoice.status,
                    });
                }

                // Update file status to UPLOADED if fileId is provided
                if (invoice.fileId) {
                    await tx
                        .update(uploadTable)
                        .set({ status: UPLOAD_STATUSES.UPLOADED })
                        .where(eq(uploadTable.id, invoice.fileId));
                }
            }
        }
    });

    return data.id;
}

export async function updateProjectAccess(
    data: CreateProjectAccessSchema & { projectId: string }
) {
    const { items, departments, projectId } = data;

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
            bHours: projectAccessTable.bHours,
            nbHours: projectAccessTable.nbHours,
        })
        .from(projectAccessTable)
        .where(eq(projectAccessTable.projectId, projectId));

    // Map of existing: key = userId, value = { accessType, bHours, nbHours }
    const existingMap = new Map<
        string,
        { accessType: string; bHours: number; nbHours: number }
    >();

    for (const entry of existingAccessList) {
        existingMap.set(entry.userId, {
            accessType: entry.accessType,
            bHours: parseFloat(entry.bHours ?? "0"),
            nbHours: parseFloat(entry.nbHours ?? "0"),
        });
    }

    // Decide what to do for each item
    const toUpdate: {
        userId: string;
        accessType: ProjectAccessTypeValue;
        bHours: number;
        nbHours: number;
    }[] = [];
    const toInsert: NewProjectAccess[] = [];
    const toRevoke: string[] = [];

    for (const item of items) {
        const existing = existingMap.get(item.userId);
        const normalizedBHours = Number(item.bHours) || 0;
        const normalizedNbHours = Number(item.nbHours) || 0;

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
                bHours: normalizedBHours.toFixed(2),
                nbHours: normalizedNbHours.toFixed(2),
            });
            continue;
        }

        // If changed → update
        const hasChanged =
            existing.accessType !== item.accessType ||
            existing.bHours !== normalizedBHours ||
            existing.nbHours !== normalizedNbHours;

        if (hasChanged) {
            toUpdate.push({
                userId: item.userId,
                accessType: item.accessType!,
                bHours: normalizedBHours,
                nbHours: normalizedNbHours,
            });
        }
    }

    // Diff department rows
    const existingDeptList = await db
        .select({
            departmentId: projectAccessDepartmentTable.departmentId,
            bHours: projectAccessDepartmentTable.bHours,
            nbHours: projectAccessDepartmentTable.nbHours,
        })
        .from(projectAccessDepartmentTable)
        .where(eq(projectAccessDepartmentTable.projectId, projectId));

    const existingDeptMap = new Map<
        string,
        { bHours: number; nbHours: number }
    >();

    for (const entry of existingDeptList) {
        existingDeptMap.set(entry.departmentId, {
            bHours: parseFloat(entry.bHours ?? "0"),
            nbHours: parseFloat(entry.nbHours ?? "0"),
        });
    }

    const deptToUpdate: {
        departmentId: string;
        bHours: number;
        nbHours: number;
    }[] = [];
    const deptToInsert: NewProjectAccessDepartment[] = [];
    const deptToRevoke: string[] = [];

    for (const dept of departments) {
        const existing = existingDeptMap.get(dept.departmentId);
        const normalizedBHours = Number(dept.bHours) || 0;
        const normalizedNbHours = Number(dept.nbHours) || 0;

        if (!dept.access) {
            if (existing) deptToRevoke.push(dept.departmentId);
            continue;
        }

        if (!existing) {
            deptToInsert.push({
                projectId,
                departmentId: dept.departmentId,
                bHours: normalizedBHours.toFixed(2),
                nbHours: normalizedNbHours.toFixed(2),
            });
            continue;
        }

        const hasChanged =
            existing.bHours !== normalizedBHours ||
            existing.nbHours !== normalizedNbHours;

        if (hasChanged) {
            deptToUpdate.push({
                departmentId: dept.departmentId,
                bHours: normalizedBHours,
                nbHours: normalizedNbHours,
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
        for (const { userId, accessType, bHours, nbHours } of toUpdate) {
            await tx
                .update(projectAccessTable)
                .set({
                    accessType,
                    bHours: bHours.toFixed(2),
                    nbHours: nbHours.toFixed(2),
                })
                .where(
                    and(
                        eq(projectAccessTable.userId, userId),
                        eq(projectAccessTable.projectId, projectId)
                    )
                );
        }

        // Department rows
        if (deptToRevoke.length > 0) {
            await tx
                .delete(projectAccessDepartmentTable)
                .where(
                    and(
                        eq(projectAccessDepartmentTable.projectId, projectId),
                        inArray(
                            projectAccessDepartmentTable.departmentId,
                            deptToRevoke
                        )
                    )
                );
        }

        if (deptToInsert.length > 0) {
            await tx.insert(projectAccessDepartmentTable).values(deptToInsert);
        }

        for (const { departmentId, bHours, nbHours } of deptToUpdate) {
            await tx
                .update(projectAccessDepartmentTable)
                .set({
                    bHours: bHours.toFixed(2),
                    nbHours: nbHours.toFixed(2),
                })
                .where(
                    and(
                        eq(projectAccessDepartmentTable.projectId, projectId),
                        eq(
                            projectAccessDepartmentTable.departmentId,
                            departmentId
                        )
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

export async function searchProjectsByName(
    query: string,
    type?: "retainer" | "project",
    clientId?: string
) {
    const trimmedQuery = query.trim();

    // Build base where condition
    let baseWhere = and(
        eq(projectTable.status, PROJECT_STATUS.ACTIVE),
        eq(projectTable.isDeleted, false)
    );

    // Add type filter if provided
    if (type) {
        baseWhere = and(baseWhere, eq(projectTable.type, type));
    }

    // Add clientId filter if provided
    if (clientId) {
        baseWhere = and(baseWhere, eq(projectTable.clientId, clientId));
    }

    // If query is empty, return any 20 projects
    if (!trimmedQuery) {
        return await db
            .select({
                id: projectTable.id,
                title: projectTable.title,
            })
            .from(projectTable)
            .where(baseWhere)
            .orderBy(projectTable.createdAt)
            .limit(20);
    }

    // Build search condition
    const searchCondition = or(
        sql`to_tsvector('english', ${projectTable.title}) @@ plainto_tsquery('english', ${trimmedQuery})`,
        ilike(projectTable.title, "%" + trimmedQuery + "%")
    );

    const projects = await db
        .select({
            id: projectTable.id,
            title: projectTable.title,
        })
        .from(projectTable)
        .where(and(baseWhere, searchCondition))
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

    // Cascade to every task (parents and subtasks both carry the same projectId)
    // and every time entry on the project, so deleted work disappears from
    // dashboards and per-project aggregates instead of orphaning live rows.
    await db.transaction(async (trx) => {
        await trx
            .update(projectTable)
            .set({ isDeleted: true })
            .where(eq(projectTable.id, id));

        await trx
            .update(taskTable)
            .set({ isDeleted: true })
            .where(
                and(eq(taskTable.projectId, id), eq(taskTable.isDeleted, false))
            );

        await trx
            .update(timeEntryTable)
            .set({ isDeleted: true })
            .where(
                and(
                    eq(timeEntryTable.projectId, id),
                    eq(timeEntryTable.isDeleted, false)
                )
            );
    });

    return id;
}

/**
 * Get project time statistics including estimated vs actual hours
 * and per-member breakdown with delta calculations
 */
export async function getProjectTimeStats(projectId: string) {
    // 1. Get all team members with their allocated hours (bHours, nbHours)
    const teamMembers = await db
        .select({
            userId: projectAccessTable.userId,
            userName: users.name,
            bHours: projectAccessTable.bHours,
            nbHours: projectAccessTable.nbHours,
        })
        .from(projectAccessTable)
        .innerJoin(users, eq(users.id, projectAccessTable.userId))
        .where(eq(projectAccessTable.projectId, projectId));

    // 2. Get actual hours per user from time entries for this project (excluding cancelled and deleted tasks)
    const actualTimeByUser = await db
        .select({
            userId: timeEntryTable.userId,
            totalHours: sum(timeEntryTable.durationInHours),
            billableHours: sql<string>`SUM(${billableHoursCase})`,
            nonBillableHours: sql<string>`SUM(${nonBillableHoursCase})`,
        })
        .from(timeEntryTable)
        .leftJoin(taskTable, eq(timeEntryTable.taskId, taskTable.id))
        .leftJoin(
            projectAccessTable,
            and(
                eq(projectAccessTable.userId, timeEntryTable.userId),
                eq(projectAccessTable.projectId, timeEntryTable.projectId)
            )
        )
        .where(
            and(
                eq(timeEntryTable.projectId, projectId),
                eq(timeEntryTable.isDeleted, false),
                or(
                    isNull(timeEntryTable.taskId),
                    eq(taskTable.isDeleted, false)
                )
            )
        )
        .groupBy(timeEntryTable.userId);

    // Create a map for quick lookup of actual hours by user
    const actualHoursMap = new Map<
        string,
        { total: number; billable: number; nonBillable: number }
    >();

    for (const entry of actualTimeByUser) {
        actualHoursMap.set(entry.userId, {
            total: parseFloat(entry.totalHours ?? "0"),
            billable: parseFloat(entry.billableHours ?? "0"),
            nonBillable: parseFloat(entry.nonBillableHours ?? "0"),
        });
    }

    // 3. Calculate per-member stats
    const byMember = teamMembers.map((member) => {
        const estimatedBillable = parseFloat(member.bHours ?? "0");
        const estimatedNonBillable = parseFloat(member.nbHours ?? "0");
        const estimatedTotal = estimatedBillable + estimatedNonBillable;

        const actual = actualHoursMap.get(member.userId) ?? {
            total: 0,
            billable: 0,
            nonBillable: 0,
        };

        return {
            userId: member.userId,
            userName: member.userName ?? "Unknown",
            estimated: {
                billable: estimatedBillable,
                nonBillable: estimatedNonBillable,
                total: estimatedTotal,
            },
            actual: {
                billable: actual.billable,
                nonBillable: actual.nonBillable,
                total: actual.total,
            },
            delta: actual.total - estimatedTotal, // Positive = over budget, Negative = under budget
        };
    });

    // 4. Calculate project totals
    const projectTotal = {
        estimatedHours: byMember.reduce((sum, m) => sum + m.estimated.total, 0),
        actualHours: byMember.reduce((sum, m) => sum + m.actual.total, 0),
        delta: 0,
    };
    projectTotal.delta = projectTotal.actualHours - projectTotal.estimatedHours;

    return {
        projectTotal,
        byMember,
    };
}

/**
 * Duplicate a project (and optionally its tasks/subtasks)
 */
export async function duplicateProject({
    projectId,
    submittedBy,
    includeTasks,
}: {
    projectId: string;
    submittedBy: string;
    includeTasks: boolean;
}) {
    const source = await getProjectById(projectId);

    if (!source) {
        throw new Error("Project not found!");
    }

    const newProject = await db.transaction(async (tx) => {
        // 1. Create the new project
        const [created] = await tx
            .insert(projectTable)
            .values({
                clientId: source.client.id,
                title: `${source.title} (Copy)`,
                description: source.description,
                startDate: source.startDate,
                endDate: source.endDate ?? undefined,
                status: PROJECT_STATUS.ACTIVE,
                type: source.type,
                additionalLinks: source.additionalLinks ?? [],
                createdBy: submittedBy,
            })
            .returning({ id: projectTable.id });

        // 2. Copy project access (team members)
        if (source.team && source.team.length > 0) {
            await tx.insert(projectAccessTable).values(
                source.team.map((member) => ({
                    projectId: created.id,
                    userId: member.user.id,
                    accessType: member.accessType,
                    bHours: member.bHours ?? "0",
                    nbHours: member.nbHours ?? "0",
                }))
            );
        }

        // 2b. Copy department access placeholders
        if (source.teamDepartments && source.teamDepartments.length > 0) {
            await tx.insert(projectAccessDepartmentTable).values(
                source.teamDepartments.map((dept) => ({
                    projectId: created.id,
                    departmentId: dept.department.id,
                    bHours: dept.bHours ?? "0",
                    nbHours: dept.nbHours ?? "0",
                }))
            );
        }

        // 3. Copy tasks and subtasks if requested
        if (includeTasks) {
            // Fetch all parent tasks (no parentTaskId)
            const parentTasks = await tx
                .select()
                .from(taskTable)
                .where(
                    and(
                        eq(taskTable.projectId, projectId),
                        eq(taskTable.isDeleted, false),
                        isNull(taskTable.parentTaskId)
                    )
                );

            // Map old task ID → new task ID for subtask re-parenting
            const taskIdMap = new Map<string, string>();

            for (const task of parentTasks) {
                const [newTask] = await tx
                    .insert(taskTable)
                    .values({
                        projectId: created.id,
                        createdBy: submittedBy,
                        title: task.title,
                        description: task.description,
                        startDate: task.startDate,
                        dueDate: task.dueDate,
                        startTime: task.startTime,
                        endTime: task.endTime,
                        estimatedHours: task.estimatedHours,
                        status: TASK_STATUS.NEW,
                        isUrgent: task.isUrgent ?? false,
                        isBillable: task.isBillable,
                        additionalLinks: task.additionalLinks ?? [],
                    })
                    .returning({ id: taskTable.id });

                taskIdMap.set(task.id, newTask.id);

                // Copy assignees for this parent task
                const assignees = await tx
                    .select()
                    .from(taskAssigneeTable)
                    .where(eq(taskAssigneeTable.taskId, task.id));

                if (assignees.length > 0) {
                    await tx.insert(taskAssigneeTable).values(
                        assignees.map((a) => ({
                            taskId: newTask.id,
                            userId: a.userId,
                        }))
                    );
                }
            }

            // Fetch all subtasks
            const subtasks = await tx
                .select()
                .from(taskTable)
                .where(
                    and(
                        eq(taskTable.projectId, projectId),
                        eq(taskTable.isDeleted, false),
                        sql`${taskTable.parentTaskId} IS NOT NULL`
                    )
                );

            for (const subtask of subtasks) {
                const newParentId = taskIdMap.get(subtask.parentTaskId!);
                if (!newParentId) continue;

                const [newSubtask] = await tx
                    .insert(taskTable)
                    .values({
                        projectId: created.id,
                        createdBy: submittedBy,
                        parentTaskId: newParentId,
                        title: subtask.title,
                        description: subtask.description,
                        startDate: subtask.startDate,
                        dueDate: subtask.dueDate,
                        startTime: subtask.startTime,
                        endTime: subtask.endTime,
                        estimatedHours: subtask.estimatedHours,
                        status: TASK_STATUS.NEW,
                        isUrgent: subtask.isUrgent ?? false,
                        isBillable: subtask.isBillable,
                        additionalLinks: subtask.additionalLinks ?? [],
                    })
                    .returning({ id: taskTable.id });

                // Copy assignees for subtask
                const assignees = await tx
                    .select()
                    .from(taskAssigneeTable)
                    .where(eq(taskAssigneeTable.taskId, subtask.id));

                if (assignees.length > 0) {
                    await tx.insert(taskAssigneeTable).values(
                        assignees.map((a) => ({
                            taskId: newSubtask.id,
                            userId: a.userId,
                        }))
                    );
                }
            }
        }

        return created;
    });

    return newProject;
}
