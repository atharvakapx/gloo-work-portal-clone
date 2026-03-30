import type { ProjectSubmission } from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    projectAccessTable,
    projectSubmissionFilesTable,
    projectSubmissionTable,
    projectTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewProjectSubmission } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { CreateProjectSubmissionSchema } from "@gloo-work-portal/validators/project-submission";
import { SQL, and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

function getSubmissionSelect() {
    return {
        id: projectSubmissionTable.id,
        description: projectSubmissionTable.description,
        projectId: projectSubmissionTable.projectId,
        responseDeadline: projectSubmissionTable.responseDeadline,
        additionalLinks: projectSubmissionTable.additionalLinks,
        isRead: projectSubmissionTable.isRead,
        isAnswered: projectSubmissionTable.isAnswered,
        responseBy: {
            id: alias(users, "response_by").id,
            name: alias(users, "response_by").name,
        },
        submittedBy: {
            id: alias(users, "submitted_by").id,
            name: alias(users, "submitted_by").name,
        },
    };
}

export async function createProjectSubmission(
    data: CreateProjectSubmissionSchema & {
        submittedBy: string;
        projectId: string;
    }
) {
    const {
        submittedBy,
        description,
        projectId,
        responseBy,
        responseDeadline,
        fileId,
        additionalLinks,
    } = data;

    // Check if the project exists
    const [existingProject] = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(eq(projectTable.id, projectId));

    if (!existingProject) {
        throw new Error(`Project with ID "${projectId}" not found.`);
    }

    // Check if the responder has access to the project
    const [responderAccess] = await db
        .select({ userId: projectAccessTable.userId })
        .from(projectAccessTable)
        .where(
            and(
                eq(projectAccessTable.projectId, projectId),
                eq(projectAccessTable.userId, responseBy)
            )
        );

    if (!responderAccess) {
        throw new Error(
            `User "${responseBy}" does not have access to project "${projectId}".`
        );
    }

    const submissionData: NewProjectSubmission = {
        projectId,
        responseDeadline: new Date(responseDeadline).toISOString(),
        submittedBy,
        description,
        responseBy,
        additionalLinks: additionalLinks,
    };

    const createdSubmission = await db.transaction(async (tx) => {
        // Insert the project submission
        const [createdSubmission] = await tx
            .insert(projectSubmissionTable)
            .values(submissionData)
            .returning({
                id: projectSubmissionTable.id,
            });

        if (fileId) {
            const [upload] = await tx
                .select({
                    key: uploadTable.key,
                    isPublic: uploadTable.isPublic,
                })
                .from(uploadTable)
                .where(eq(uploadTable.id, fileId));

            if (!upload) {
                throw new Error("Upload not found!");
            }

            const doesFileExist = await storage.doesFileExist({
                key: upload.key,
                isPublic: upload.isPublic,
            });

            if (!doesFileExist) {
                throw new Error("Upload not found!");
            }

            await tx.insert(projectSubmissionFilesTable).values({
                fileId,
                projectSubmissionId: createdSubmission.id,
            });
        }

        return createdSubmission;
    });

    return createdSubmission;
}

export async function getAllSubmissionsOfUser(
    params: ApiParams,
    { projectId }: { projectId: string }
) {
    const { sort, search, filter } = params;

    const searchWhere = buildSearchQuery({
        table: projectSubmissionTable,
        search,
        searchColumns: ["description"],
    });

    const filterWhere = buildFilterQuery({
        table: projectSubmissionTable,
        filter,
        filterColumns: ["description"],
    });

    let defaultWhere: SQL<unknown> | undefined = eq(
        projectSubmissionTable.projectId,
        projectId
    );

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere);
    }

    // If there's a filter, combine with AND
    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere);
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: projectSubmissionTable,
        sort,
        sortColumns: ["responseDeadline"],
    });

    const responseByTable = alias(users, "response_by");
    const submittedByTable = alias(users, "submitted_by");

    const query = db
        .select(getSubmissionSelect())
        .from(projectSubmissionTable)
        .innerJoin(
            submittedByTable,
            eq(projectSubmissionTable.submittedBy, submittedByTable.id)
        )
        .innerJoin(
            responseByTable,
            eq(projectSubmissionTable.responseBy, responseByTable.id)
        )
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const submissions = await query;

    const result: ProjectSubmission[] = [];

    for (const submission of submissions) {
        const [file] = await db
            .select({
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            })
            .from(projectSubmissionFilesTable)
            .innerJoin(
                uploadTable,
                eq(uploadTable.id, projectSubmissionFilesTable.fileId)
            )
            .where(
                eq(
                    projectSubmissionFilesTable.projectSubmissionId,
                    submission.id
                )
            );

        if (!file || !file.key) {
            result.push({
                ...submission,
                attachment: {
                    id: null,
                    key: null,
                    isPublic: null,
                    url: null,
                },
            });
            continue;
        }

        const url = await storage.getFileUrl({
            key: file.key,
            isPublic: file.isPublic,
        });

        result.push({
            ...submission,
            attachment: {
                url,
                ...file,
            },
        });
    }

    const totalItemsCount = await getTotalCount({
        table: projectSubmissionTable,
        where: defaultWhere,
    });

    return {
        submissions: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getProjectSubmissionById(submissionId: string) {
    const [submission] = await db
        .select({
            id: projectSubmissionTable.id,
            projectId: projectSubmissionTable.projectId,
            submittedBy: projectSubmissionTable.submittedBy,
            responseBy: projectSubmissionTable.responseBy,
            isAnswered: projectSubmissionTable.isAnswered,
        })
        .from(projectSubmissionTable)
        .where(eq(projectSubmissionTable.id, submissionId));

    return submission;
}

export async function markProjectSubmissionAsAnswered({
    submissionId,
    isAnswered,
}: {
    submissionId: string;
    isAnswered: boolean;
}) {
    const [submission] = await db
        .select({ id: projectSubmissionTable.id })
        .from(projectSubmissionTable)
        .where(eq(projectSubmissionTable.id, submissionId));

    if (!submission) {
        throw new Error("Project submission not found!");
    }

    await db
        .update(projectSubmissionTable)
        .set({ isAnswered })
        .where(eq(projectSubmissionTable.id, submissionId));

    return { id: submissionId, isAnswered };
}

export async function markProjectSubmissionAsRead({
    submissionId,
}: {
    submissionId: string;
}) {
    const [submission] = await db
        .select({ id: projectSubmissionTable.id })
        .from(projectSubmissionTable)
        .where(eq(projectSubmissionTable.id, submissionId));

    if (!submission) {
        throw new Error("Project submission not found!");
    }

    await db
        .update(projectSubmissionTable)
        .set({ isRead: true })
        .where(eq(projectSubmissionTable.id, submissionId));

    return { id: submissionId };
}

export async function getPendingProjectResponseRequests({
    userId,
}: {
    userId: string;
}) {
    const responseByTable = alias(users, "response_by");
    const submittedByTable = alias(users, "submitted_by");

    const submissions = await db
        .select({
            ...getSubmissionSelect(),
            project: {
                title: projectTable.title,
                id: projectTable.id,
            },
        })
        .from(projectSubmissionTable)
        .innerJoin(
            submittedByTable,
            eq(projectSubmissionTable.submittedBy, submittedByTable.id)
        )
        .innerJoin(
            responseByTable,
            eq(projectSubmissionTable.responseBy, responseByTable.id)
        )
        .innerJoin(
            projectTable,
            eq(projectSubmissionTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectSubmissionTable.responseBy, userId),
                eq(projectSubmissionTable.isAnswered, false)
            )
        )
        .orderBy(desc(projectSubmissionTable.createdAt));

    const result: (ProjectSubmission & {
        project: { title: string; id: string };
    })[] = [];

    for (const submission of submissions) {
        const [file] = await db
            .select({
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            })
            .from(projectSubmissionFilesTable)
            .innerJoin(
                uploadTable,
                eq(uploadTable.id, projectSubmissionFilesTable.fileId)
            )
            .where(
                eq(
                    projectSubmissionFilesTable.projectSubmissionId,
                    submission.id
                )
            );

        if (!file || !file.key) {
            result.push({
                ...submission,
                attachment: {
                    id: null,
                    key: null,
                    isPublic: null,
                    url: null,
                },
            });
            continue;
        }

        const url = await storage.getFileUrl({
            key: file.key,
            isPublic: file.isPublic,
        });

        result.push({
            ...submission,
            attachment: {
                url,
                ...file,
            },
        });
    }

    return result;
}
