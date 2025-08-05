import type { Project } from "@gloo-work-portal/api-types";
import { db } from "@gloo-work-portal/db";
import { clientTable, projectTable, users } from "@gloo-work-portal/db/schemas";
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import type { CreateProjectSchema } from "@gloo-work-portal/validators/project";
import { count, eq } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

function getProjectSelect() {
    return {
        id: projectTable.id,
        description: projectTable.description,
        startDate: projectTable.startDate,
        endDate: projectTable.endDate,
        status: projectTable.status,
        title: projectTable.title,
        createdBy: {
            id: users.id,
            name: users.name,
        },
        client: {
            id: clientTable.id,
            name: clientTable.name,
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
        })
        .returning({
            id: projectTable.id,
        });

    return project;
}

export async function getAllProjectsOfClient(
    paginationParams: ApiPaginationParams,
    { clientId }: { clientId: string }
) {
    const [{ totalProjectsCount }] = await db
        .select({ totalProjectsCount: count(projectTable.id) })
        .from(projectTable)
        .where(eq(projectTable.clientId, clientId));

    const projects: Project[] = await db
        .select(getProjectSelect())
        .from(projectTable)
        .innerJoin(clientTable, eq(clientTable.id, projectTable.clientId))
        .innerJoin(users, eq(projectTable.createdBy, users.id))
        .where(eq(clientTable.id, clientId))
        .limit(paginationParams.limit)
        .offset(paginationParams.offset);

    return {
        projects,
        ...getPaginationMetadata({
            paginationParams,
            totalItemsCount: totalProjectsCount,
        }),
    };
}
