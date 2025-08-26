import { pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";
import { projectTable } from "./project";

export const quotationTable = pgTable("quotations", {
    id: getTableIdColumnType("QUOTATION"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    clientId: text("client_id")
        .notNull()
        .references(() => clientTable.id),
    projectId: text("project_id")
        .notNull()
        .references(() => projectTable.id),
});
