import type { TaskSubmission } from "@gloo-work-portal/api-types";
import { NOTIFICATION_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    taskSubmissionFilesTable,
    taskSubmissionTable,
    taskTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewTaskSubmission } from "@gloo-work-portal/db/types";
import { notificationService } from "@gloo-work-portal/services/notifications";
import { storage } from "@gloo-work-portal/services/storage";
import type { CreateTaskSubmissionSchema } from "@gloo-work-portal/validators/task-submission";
import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

function getSubmissionSelect() {
    return {
        id: taskSubmissionTable.id,
        description: taskSubmissionTable.description,
        taskId: taskSubmissionTable.taskId,
        responseDeadline: taskSubmissionTable.responseDeadline,
        additionalLinks: taskSubmissionTable.additionalLinks,
        isRead: taskSubmissionTable.isRead,
        isAnswered: taskSubmissionTable.isAnswered,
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

export async function createTaskSubmission(
    data: CreateTaskSubmissionSchema & {
        submittedBy: string;
        taskId: string;
    }
) {
    const {
        submittedBy,
        description,
        taskId,
        responseBy,
        responseDeadline,
        fileId,
        additionalLinks,
    } = data;

    // Check if the task exists and get its details
    const [existingTask] = await db
        .select({
            id: taskTable.id,
            title: taskTable.title,
            projectId: taskTable.projectId,
        })
        .from(taskTable)
        .where(eq(taskTable.id, taskId));

    if (!existingTask) {
        throw new Error(`Task with ID "${taskId}" not found.`);
    }

    // Get the submitter's name for the notification
    const [submitter] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, submittedBy));

    const submissionData: NewTaskSubmission = {
        taskId,
        responseDeadline: new Date(responseDeadline).toISOString(),
        submittedBy,
        description,
        responseBy,
        additionalLinks: additionalLinks,
    };

    const createdSubmission = await db.transaction(
        async (tx): Promise<{ id: string }> => {
            // Insert the task submission
            const [createdSubmission] = await tx
                .insert(taskSubmissionTable)
                .values(submissionData)
                .returning({
                    id: taskSubmissionTable.id,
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

                await tx.insert(taskSubmissionFilesTable).values({
                    fileId,
                    taskSubmissionId: createdSubmission.id,
                });
            }

            return createdSubmission;
        }
    );

    // Send notification to the person who needs to respond
    if (responseBy) {
        try {
            await notificationService.sendToUser(responseBy, {
                type: NOTIFICATION_TYPES.SUBMISSIONS.RESPONSE_REQUESTED,
                title: "Response Requested",
                description: `${submitter?.name || "Someone"} requested a response from you on task "${existingTask.title}"`,
                link: `/dashboard/projects/${existingTask.projectId}/tasks/${taskId}`,
                triggeredByUserId: submittedBy,
                metadata: {
                    taskId,
                    taskTitle: existingTask.title,
                    submissionId: createdSubmission.id,
                    submittedBy,
                    submitterName: submitter?.name,
                },
            });
        } catch (error) {
            // Log the error but don't fail the submission creation
            console.error(
                "Failed to send response request notification:",
                error
            );
        }
    }

    return createdSubmission;
}

export async function getAllSubmissionsOfTask({ taskId }: { taskId: string }) {
    const responseByTable = alias(users, "response_by");
    const submittedByTable = alias(users, "submitted_by");

    const submissions = await db
        .select(getSubmissionSelect())
        .from(taskSubmissionTable)
        .innerJoin(
            submittedByTable,
            eq(taskSubmissionTable.submittedBy, submittedByTable.id)
        )
        .leftJoin(
            responseByTable,
            eq(taskSubmissionTable.responseBy, responseByTable.id)
        )
        .where(eq(taskSubmissionTable.taskId, taskId))
        .orderBy(desc(taskSubmissionTable.createdAt));

    const result: TaskSubmission[] = [];

    for (const submission of submissions) {
        const [file] = await db
            .select({
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            })
            .from(taskSubmissionFilesTable)
            .innerJoin(
                uploadTable,
                eq(uploadTable.id, taskSubmissionFilesTable.fileId)
            )
            .where(
                eq(taskSubmissionFilesTable.taskSubmissionId, submission.id)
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

export async function getPendingResponseRequests({
    userId,
}: {
    userId: string;
}) {
    const responseByTable = alias(users, "response_by");
    const submittedByTable = alias(users, "submitted_by");

    const submissions = await db
        .select({
            ...getSubmissionSelect(),
            task: {
                title: taskTable.title,
                projectId: taskTable.projectId,
            },
        })
        .from(taskSubmissionTable)
        .innerJoin(
            submittedByTable,
            eq(taskSubmissionTable.submittedBy, submittedByTable.id)
        )
        .leftJoin(
            responseByTable,
            eq(taskSubmissionTable.responseBy, responseByTable.id)
        )
        .innerJoin(taskTable, eq(taskSubmissionTable.taskId, taskTable.id))
        .where(
            and(
                eq(taskSubmissionTable.responseBy, userId),
                eq(taskSubmissionTable.isAnswered, false)
            )
        )
        .orderBy(desc(taskSubmissionTable.createdAt));

    const result: (TaskSubmission & {
        task: { title: string; projectId: string };
    })[] = [];

    for (const submission of submissions) {
        const [file] = await db
            .select({
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            })
            .from(taskSubmissionFilesTable)
            .innerJoin(
                uploadTable,
                eq(uploadTable.id, taskSubmissionFilesTable.fileId)
            )
            .where(
                eq(taskSubmissionFilesTable.taskSubmissionId, submission.id)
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

export async function markTaskSubmissionAsRead({
    submissionId,
}: {
    submissionId: string;
}) {
    const [submission] = await db
        .select({ id: taskSubmissionTable.id })
        .from(taskSubmissionTable)
        .where(eq(taskSubmissionTable.id, submissionId));

    if (!submission) {
        throw new Error("Task submission not found!");
    }

    await db
        .update(taskSubmissionTable)
        .set({ isRead: true })
        .where(eq(taskSubmissionTable.id, submissionId));

    return { id: submissionId };
}

export async function getTaskSubmissionById(submissionId: string) {
    const [submission] = await db
        .select({
            id: taskSubmissionTable.id,
            taskId: taskSubmissionTable.taskId,
            submittedBy: taskSubmissionTable.submittedBy,
            responseBy: taskSubmissionTable.responseBy,
            isAnswered: taskSubmissionTable.isAnswered,
        })
        .from(taskSubmissionTable)
        .where(eq(taskSubmissionTable.id, submissionId));

    return submission;
}

export async function markTaskSubmissionAsAnswered({
    submissionId,
    isAnswered,
}: {
    submissionId: string;
    isAnswered: boolean;
}) {
    const [submission] = await db
        .select({ id: taskSubmissionTable.id })
        .from(taskSubmissionTable)
        .where(eq(taskSubmissionTable.id, submissionId));

    if (!submission) {
        throw new Error("Task submission not found!");
    }

    await db
        .update(taskSubmissionTable)
        .set({ isAnswered })
        .where(eq(taskSubmissionTable.id, submissionId));

    return { id: submissionId, isAnswered };
}
