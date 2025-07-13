import { UPLOAD_STATUSES } from "@gloo-work-portal/constants/db";
import type {
    UploadStatusValue,
    UploadTypeValue,
} from "@gloo-work-portal/types/db";
import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const uploadTable = pgTable("uploads", {
    id: getTableIdColumnType("UPLOAD"),
    ...getTableTrackingColumns(),
    uploadedBy: text("uploaded_by")
        .notNull()
        .references(() => users.id),
    type: text("type").notNull().$type<UploadTypeValue>(),
    key: text("key").notNull(),
    size: integer("size").notNull(),
    fileType: text("file_type").notNull(),
    status: text("status")
        .notNull()
        .$type<UploadStatusValue>()
        .default(UPLOAD_STATUSES.PENDING),
    isPublic: boolean("is_public").notNull(),
});
