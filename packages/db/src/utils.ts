import { text, timestamp } from "drizzle-orm/pg-core";

import {
    BASE_DB_ID_LENGTH,
    DB_ID_PREFIXES,
} from "@gloo-work-portal/constants/db";
import type { DbIdPrefix } from "@gloo-work-portal/types/db";
import { generateUniqueId } from "@gloo-work-portal/utils/general";

export function getDbIdLength(prefix: DbIdPrefix) {
    return BASE_DB_ID_LENGTH + DB_ID_PREFIXES[prefix].length + 1;
}

export function generateDbId(prefix: DbIdPrefix) {
    return `${DB_ID_PREFIXES[prefix]}_${generateUniqueId()}`;
}

export function getTableTrackingColumns() {
    return {
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at").$onUpdateFn(() => new Date()),
    };
}

export function getTableIdColumnType(prefix: DbIdPrefix) {
    return text("id")
        .primaryKey()
        .$defaultFn(() => generateDbId(prefix));
}
