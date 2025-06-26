import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import { pgTable, text } from "drizzle-orm/pg-core";
import { getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const appAccessTable = pgTable("app_access", {
    ...getTableTrackingColumns(),
    userId: text("user_id")
        .notNull()
        .references(() => users.id),
    app: text("app").notNull().$type<AppValue>(),
    accessType: text("access_type").notNull().$type<AppAccessTypeValue>(),
});
