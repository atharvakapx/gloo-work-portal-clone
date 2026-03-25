import { db } from "@gloo-work-portal/db";
import { teamRuleSectionTable, users } from "@gloo-work-portal/db/schemas";
import type { NewTeamRuleSection } from "@gloo-work-portal/db/types";
import type {
    CreateTeamRuleSectionSchema,
    UpdateTeamRuleSectionSchema,
} from "@gloo-work-portal/validators/team-rule";
import { and, asc, eq, max, ne } from "drizzle-orm";

const updatedByUsers = db
    .select({ id: users.id, name: users.name })
    .from(users)
    .as("updated_by_users");

function getTeamRuleSectionSelect() {
    return {
        id: teamRuleSectionTable.id,
        title: teamRuleSectionTable.title,
        tabTitle: teamRuleSectionTable.tabTitle,
        slug: teamRuleSectionTable.slug,
        content: teamRuleSectionTable.content,
        sortOrder: teamRuleSectionTable.sortOrder,
        isPublished: teamRuleSectionTable.isPublished,
        createdBy: {
            id: users.id,
            name: users.name,
        },
        updatedBy: {
            id: updatedByUsers.id,
            name: updatedByUsers.name,
        },
        createdAt: teamRuleSectionTable.createdAt,
        updatedAt: teamRuleSectionTable.updatedAt,
    };
}

function baseTeamRuleSectionQuery() {
    return db
        .select(getTeamRuleSectionSelect())
        .from(teamRuleSectionTable)
        .innerJoin(users, eq(teamRuleSectionTable.createdBy, users.id))
        .leftJoin(
            updatedByUsers,
            eq(teamRuleSectionTable.updatedBy, updatedByUsers.id)
        );
}

export async function getPublishedTeamRuleSections() {
    const sections = await baseTeamRuleSectionQuery()
        .where(
            and(
                eq(teamRuleSectionTable.isDeleted, false),
                eq(teamRuleSectionTable.isPublished, true)
            )
        )
        .orderBy(asc(teamRuleSectionTable.sortOrder));

    return sections;
}

export async function getAllTeamRuleSections() {
    const sections = await baseTeamRuleSectionQuery()
        .where(eq(teamRuleSectionTable.isDeleted, false))
        .orderBy(asc(teamRuleSectionTable.sortOrder));

    return sections;
}

export async function getTeamRuleSectionById(id: string) {
    const [section] = await baseTeamRuleSectionQuery().where(
        and(
            eq(teamRuleSectionTable.id, id),
            eq(teamRuleSectionTable.isDeleted, false)
        )
    );

    return section;
}

export async function createTeamRuleSection(
    data: CreateTeamRuleSectionSchema & { createdBy: string }
) {
    // Check slug uniqueness among non-deleted rows
    const [existingSlug] = await db
        .select({ id: teamRuleSectionTable.id })
        .from(teamRuleSectionTable)
        .where(
            and(
                eq(teamRuleSectionTable.slug, data.slug),
                eq(teamRuleSectionTable.isDeleted, false)
            )
        );

    if (existingSlug) {
        throw new Error("A section with this slug already exists!");
    }

    // Auto-calculate sortOrder if not provided
    let sortOrder = data.sortOrder;
    if (sortOrder === undefined) {
        const [result] = await db
            .select({ maxOrder: max(teamRuleSectionTable.sortOrder) })
            .from(teamRuleSectionTable)
            .where(eq(teamRuleSectionTable.isDeleted, false));

        sortOrder = (result?.maxOrder ?? -1) + 1;
    }

    const sectionData: NewTeamRuleSection = {
        title: data.title,
        tabTitle: data.tabTitle,
        slug: data.slug,
        content: data.content,
        sortOrder,
        isPublished: data.isPublished,
        createdBy: data.createdBy,
    };

    const [section] = await db
        .insert(teamRuleSectionTable)
        .values(sectionData)
        .returning({ id: teamRuleSectionTable.id });

    return section;
}

export async function updateTeamRuleSection(
    data: UpdateTeamRuleSectionSchema & { id: string; updatedBy: string }
) {
    const [existing] = await db
        .select({ id: teamRuleSectionTable.id })
        .from(teamRuleSectionTable)
        .where(
            and(
                eq(teamRuleSectionTable.id, data.id),
                eq(teamRuleSectionTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new Error("Team rule section not found!");
    }

    // If slug is being changed, check uniqueness
    if (data.slug) {
        const [existingSlug] = await db
            .select({ id: teamRuleSectionTable.id })
            .from(teamRuleSectionTable)
            .where(
                and(
                    eq(teamRuleSectionTable.slug, data.slug),
                    eq(teamRuleSectionTable.isDeleted, false),
                    ne(teamRuleSectionTable.id, data.id)
                )
            );

        if (existingSlug) {
            throw new Error("A section with this slug already exists!");
        }
    }

    const updateData: Partial<NewTeamRuleSection> = {
        updatedBy: data.updatedBy,
    };

    if (data.title !== undefined) updateData.title = data.title;
    if (data.tabTitle !== undefined) updateData.tabTitle = data.tabTitle;
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;
    if (data.isPublished !== undefined)
        updateData.isPublished = data.isPublished;

    await db
        .update(teamRuleSectionTable)
        .set(updateData)
        .where(eq(teamRuleSectionTable.id, data.id));

    return { id: data.id };
}

export async function deleteTeamRuleSection(id: string, deletedBy: string) {
    const [existing] = await db
        .select({ id: teamRuleSectionTable.id })
        .from(teamRuleSectionTable)
        .where(
            and(
                eq(teamRuleSectionTable.id, id),
                eq(teamRuleSectionTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new Error("Team rule section not found!");
    }

    await db
        .update(teamRuleSectionTable)
        .set({ isDeleted: true, deletedBy })
        .where(eq(teamRuleSectionTable.id, id));

    return { id };
}

export async function reorderTeamRuleSections(orderedIds: string[]) {
    // Validate all IDs exist and aren't deleted
    const existingSections = await db
        .select({ id: teamRuleSectionTable.id })
        .from(teamRuleSectionTable)
        .where(eq(teamRuleSectionTable.isDeleted, false));

    const existingIds = new Set(existingSections.map((s) => s.id));

    if (orderedIds.length !== existingSections.length) {
        throw new Error("Ordered IDs must include all active sections!");
    }

    for (const id of orderedIds) {
        if (!existingIds.has(id)) {
            throw new Error(`Section with id "${id}" not found!`);
        }
    }

    await db.transaction(async (tx) => {
        for (let i = 0; i < orderedIds.length; i++) {
            await tx
                .update(teamRuleSectionTable)
                .set({ sortOrder: i })
                .where(eq(teamRuleSectionTable.id, orderedIds[i]));
        }
    });

    return { success: true };
}
