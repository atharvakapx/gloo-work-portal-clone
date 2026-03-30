import {
    QUOTATION_PRICING_TYPES,
    QUOTATION_STATUS,
} from "@gloo-work-portal/constants/db";
import type {
    QuotationPricingTypeValue,
    QuotationStatusValue,
} from "@gloo-work-portal/types/db";
import { numeric, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";
import { projectTable } from "./project";
import { serviceTable } from "./service";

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

    totalExternalCosts: numeric("total_external_costs", {
        precision: 10,
        scale: 2,
    }),
    externalCost: numeric("external_cost", {
        precision: 10,
        scale: 2,
    }),
    agencyMarginPercentage: numeric("agency_margin_percentage", {
        precision: 5,
        scale: 2,
    }),
    totalCost: numeric("total_cost", {
        precision: 10,
        scale: 2,
    }),
    pricingType: text("pricing_type")
        .notNull()
        .$type<QuotationPricingTypeValue>()
        .default(QUOTATION_PRICING_TYPES.SUGGESTED),
    status: text("status")
        .notNull()
        .$type<QuotationStatusValue>()
        .default(QUOTATION_STATUS.PENDING),
});

export const quotationServiceTable = pgTable(
    "quotation_services",
    {
        ...getTableTrackingColumns(),
        quotationId: text("quotation_id")
            .notNull()
            .references(() => quotationTable.id),
        serviceId: text("service_id")
            .notNull()
            .references(() => serviceTable.id),
    },
    (table) => [
        primaryKey({
            columns: [table.quotationId, table.serviceId],
            name: "quotation_service_pk",
        }),
    ]
);
