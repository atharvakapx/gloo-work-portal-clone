import type { UploadTypeValue } from "@gloo-work-portal/types/db";
import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const uploadTable = pgTable("uploads", {
    id: getTableIdColumnType("UPLOAD"),
    ...getTableTrackingColumns(),
    uploadedBy: text("uploaded_by")
        .notNull()
        .references(() => users.id),
    type: text("type").notNull().$type<UploadTypeValue>(),
    path: text("path").notNull(),
    size: integer("size").notNull(),
    fileType: text("file_type").notNull(),
});
