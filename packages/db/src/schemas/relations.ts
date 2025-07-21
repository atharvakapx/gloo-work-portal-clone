import { relations } from "drizzle-orm";
import {
    appAccessTable,
    expenseItemsTable,
    expenseTable,
    leadLogsTable,
    leadTable,
    passwordAccessTable,
    passwordTable,
    projectAccessTable,
    projectSubmissionFilesTable,
    projectSubmissionTable,
    projectTable,
    recurrencePatternTable,
    sessions,
    timeEntryTable,
    uploadTable,
    users,
} from ".";

export const usersRelations = relations(users, ({ many }) => ({
    sessions: many(sessions),
    expenses: many(expenseTable),
    projects: many(projectTable),
    timeEntries: many(timeEntryTable),
    uploads: many(uploadTable),
    leads: many(leadTable),
    leadLogs: many(leadLogsTable),
    passwordAccess: many(passwordAccessTable),
    projectAccess: many(projectAccessTable),
    projectSubmissions: many(projectSubmissionTable),
    appAccess: many(appAccessTable),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
    user: one(users, {
        fields: [sessions.userId],
        references: [users.id],
    }),
}));

export const expenseRelations = relations(expenseTable, ({ one, many }) => ({
    submittedBy: one(users, {
        fields: [expenseTable.submittedBy],
        references: [users.id],
    }),
    project: one(projectTable, {
        fields: [expenseTable.projectId],
        references: [projectTable.id],
    }),
    items: many(expenseItemsTable),
}));

export const expenseItemsRelations = relations(
    expenseItemsTable,
    ({ one }) => ({
        expense: one(expenseTable, {
            fields: [expenseItemsTable.expenseId],
            references: [expenseTable.id],
        }),
        file: one(uploadTable, {
            fields: [expenseItemsTable.fileId],
            references: [uploadTable.id],
        }),
    })
);

export const projectRelations = relations(projectTable, ({ one, many }) => ({
    createdBy: one(users, {
        fields: [projectTable.createdBy],
        references: [users.id],
    }),
    client: one(users, {
        fields: [projectTable.clientId],
        references: [users.id],
    }),
    expenses: many(expenseTable),
    timeEntries: many(timeEntryTable),
    projectAccess: many(projectAccessTable),
    projectSubmissions: many(projectSubmissionTable),
}));

export const timeEntryRelations = relations(timeEntryTable, ({ one }) => ({
    user: one(users, {
        fields: [timeEntryTable.userId],
        references: [users.id],
    }),
    createdBy: one(users, {
        fields: [timeEntryTable.createdBy],
        references: [users.id],
    }),
    project: one(projectTable, {
        fields: [timeEntryTable.projectId],
        references: [projectTable.id],
    }),
    recurrencePattern: one(recurrencePatternTable, {
        fields: [timeEntryTable.recurrencePatternId],
        references: [recurrencePatternTable.id],
    }),
}));

export const uploadRelations = relations(uploadTable, ({ one }) => ({
    uploadedBy: one(users, {
        fields: [uploadTable.uploadedBy],
        references: [users.id],
    }),
}));

export const leadRelations = relations(leadTable, ({ one, many }) => ({
    createdBy: one(users, {
        fields: [leadTable.createdBy],
        references: [users.id],
    }),
    owner: one(users, {
        fields: [leadTable.ownerId],
        references: [users.id],
    }),
    logs: many(leadLogsTable),
}));

export const leadLogsRelations = relations(leadLogsTable, ({ one }) => ({
    lead: one(leadTable, {
        fields: [leadLogsTable.leadId],
        references: [leadTable.id],
    }),
    changedBy: one(users, {
        fields: [leadLogsTable.changedBy],
        references: [users.id],
    }),
}));

export const passwordRelations = relations(passwordTable, ({ one, many }) => ({
    createdBy: one(users, {
        fields: [passwordTable.createdBy],
        references: [users.id],
    }),
    access: many(passwordAccessTable),
}));

export const passwordAccessRelations = relations(
    passwordAccessTable,
    ({ one }) => ({
        password: one(passwordTable, {
            fields: [passwordAccessTable.passwordId],
            references: [passwordTable.id],
        }),
        user: one(users, {
            fields: [passwordAccessTable.userId],
            references: [users.id],
        }),
    })
);

export const projectAccessRelations = relations(
    projectAccessTable,
    ({ one }) => ({
        project: one(projectTable, {
            fields: [projectAccessTable.projectId],
            references: [projectTable.id],
        }),
        user: one(users, {
            fields: [projectAccessTable.userId],
            references: [users.id],
        }),
    })
);

export const projectSubmissionRelations = relations(
    projectSubmissionTable,
    ({ one, many }) => ({
        project: one(projectTable, {
            fields: [projectSubmissionTable.projectId],
            references: [projectTable.id],
        }),
        submittedBy: one(users, {
            fields: [projectSubmissionTable.submittedBy],
            references: [users.id],
        }),
        responseBy: one(users, {
            fields: [projectSubmissionTable.responseBy],
            references: [users.id],
        }),
        files: many(projectSubmissionFilesTable),
    })
);

export const projectSubmissionFilesRelations = relations(
    projectSubmissionFilesTable,
    ({ one }) => ({
        projectSubmission: one(projectSubmissionTable, {
            fields: [projectSubmissionFilesTable.projectSubmissionId],
            references: [projectSubmissionTable.id],
        }),
        file: one(uploadTable, {
            fields: [projectSubmissionFilesTable.fileId],
            references: [uploadTable.id],
        }),
    })
);

export const appAccessRelations = relations(appAccessTable, ({ one }) => ({
    user: one(users, {
        fields: [appAccessTable.userId],
        references: [users.id],
    }),
}));
