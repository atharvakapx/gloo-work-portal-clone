import { db } from "@gloo-work-portal/db";
import { leadTable, uploadTable, users } from "@gloo-work-portal/db/schemas";
import type { NewLead } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type {
    CreateLeadSchema,
    UpdateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { eq } from "drizzle-orm";

export async function createLead(
    data: CreateLeadSchema & { submittedBy: string }
) {
    const [owner] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.ownerId));

    if (!owner) {
        throw new Error("Owner doesn't exist!");
    }

    const leadData: NewLead = {
        estimatedCost: data.estimatedCost.toFixed(2),
        estimatedValue: data.estimatedValue.toFixed(2),
        ownerId: data.ownerId,
        priority: data.priority,
        type: data.type,
        contactEmail: data.contactEmail,
        companyName: data.companyName,
        companyUrl: data.companyUrl,
        confidence: data.confidence,
        contactName: data.contactName,
        estimatedCloseDate: new Date(data.estimatedCloseDate).toISOString(),
        status: data.status,
        createdBy: data.submittedBy,
    };

    if (data.fileId) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
            .from(uploadTable)
            .where(eq(uploadTable.id, data.fileId));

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

        leadData.estimatedCostFileId = data.fileId;
    }

    const [lead] = await db.insert(leadTable).values(leadData).returning({
        id: leadTable.id,
    });

    return lead;
}

export async function getAllLeads() {}

export async function getLeadById() {}

export async function updateLead(data: UpdateLeadSchema & { id: string }) {
    // Check if lead exists
    const [existingLead] = await db
        .select({ id: leadTable.id })
        .from(leadTable)
        .where(eq(leadTable.id, data.id));

    if (!existingLead) {
        throw new Error("Lead not found!");
    }

    const { id, fileId, ...rest } = data;
    const leadData: Partial<NewLead> = {};

    (Object.entries(rest) as [keyof typeof leadData, unknown][]).forEach(
        ([key, value]) => {
            if (value !== undefined) {
                leadData[key] = value as never;
            }
        }
    );

    if (fileId) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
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

        leadData.estimatedCostFileId = fileId;
    }

    // If no updatable fields are provided, skip DB write
    if (Object.keys(leadData).length === 0) {
        throw new Error("No valid fields to update.");
    }

    await db.update(leadTable).set(leadTable).where(eq(leadTable.id, id));

    return data.id;
}
