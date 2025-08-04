import { db } from "@gloo-work-portal/db";
import { clientTable, projectTable } from "@gloo-work-portal/db/schemas";
import type { CreateProjectSchema } from "@gloo-work-portal/validators/project";
import { eq } from "drizzle-orm";

// function getProjectSelect() {
//     return {
//         id: clientTable.id,
//         type: clientTable.type,
//         phone: clientTable.phone,
//         description: clientTable.description,
//         email: clientTable.email,
//         name: clientTable.name,
//         address: clientTable.address,
//         isActive: clientTable.isActive,
//         notes: clientTable.notes,
//         website: clientTable.website,
//         createdBy: {
//             id: users.id,
//             name: users.name,
//         },
//     };
// }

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
