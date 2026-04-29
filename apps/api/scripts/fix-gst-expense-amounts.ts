#!/usr/bin/env tsx

import { db } from "@gloo-work-portal/db";
import { expenseItemsTable, expenseTable } from "@gloo-work-portal/db/schemas";
import { eq, inArray, sql } from "drizzle-orm";

const GST_RATE_PERCENT = 9;
const GST_DIVISOR = 1 + GST_RATE_PERCENT / 100;

const SEPARATOR_WIDTH = 60;
const SEPARATOR_LINE = "=".repeat(SEPARATOR_WIDTH);
const SEPARATOR_DASH = "-".repeat(SEPARATOR_WIDTH);

const SAMPLE_ROWS = 10;

function toFixed2(value: number): string {
    return value.toFixed(2);
}

type AffectedItem = {
    id: string;
    expenseId: string;
    oldAmount: string;
    newAmount: string;
};

async function loadAffectedItems(): Promise<AffectedItem[]> {
    const rows = await db
        .select({
            id: expenseItemsTable.id,
            expenseId: expenseItemsTable.expenseId,
            amount: expenseItemsTable.amount,
        })
        .from(expenseItemsTable)
        .where(eq(expenseItemsTable.includeGst, true));

    return rows.map((row) => ({
        id: row.id,
        expenseId: row.expenseId,
        oldAmount: row.amount,
        newAmount: toFixed2(Number(row.amount) / GST_DIVISOR),
    }));
}

function displaySummary(items: AffectedItem[], forceFlag: boolean): void {
    const affectedExpenseIds = new Set(items.map((i) => i.expenseId));

    const oldSum = items.reduce((acc, i) => acc + Number(i.oldAmount), 0);
    const newSum = items.reduce((acc, i) => acc + Number(i.newAmount), 0);
    const delta = oldSum - newSum;

    console.log("\n" + SEPARATOR_DASH);
    console.log(forceFlag ? "EXECUTING" : "DRY RUN - No changes will be made");
    console.log(SEPARATOR_DASH);
    console.log(
        `GST rate assumed: ${GST_RATE_PERCENT}% (divisor: ${GST_DIVISOR})`
    );
    console.log(`Affected expense_items: ${items.length}`);
    console.log(`Affected parent expenses: ${affectedExpenseIds.size}`);
    console.log(`Sum of current item amounts: ${toFixed2(oldSum)}`);
    console.log(`Sum of corrected item amounts: ${toFixed2(newSum)}`);
    console.log(`Total delta to remove: ${toFixed2(delta)}`);

    if (items.length === 0) {
        return;
    }

    const sample = items.slice(0, SAMPLE_ROWS);
    console.log(`\nSample (first ${sample.length} of ${items.length}):`);
    console.log(
        `   ${"item_id".padEnd(30)} ${"old".padStart(10)} -> ${"new".padStart(10)}`
    );
    for (const item of sample) {
        console.log(
            `   ${item.id.padEnd(30)} ${item.oldAmount.padStart(10)} -> ${item.newAmount.padStart(10)}`
        );
    }

    if (!forceFlag) {
        console.log("\nTo execute, re-run with --force:");
        console.log("   pnpm run fix:gst-amounts -- --force");
    }
    console.log(SEPARATOR_DASH);
}

async function applyFix(items: AffectedItem[]): Promise<void> {
    const affectedExpenseIds = Array.from(
        new Set(items.map((i) => i.expenseId))
    );

    await db.transaction(async (tx) => {
        console.log(`\n[STEP 4a] Updating ${items.length} expense_items...`);
        for (const item of items) {
            await tx
                .update(expenseItemsTable)
                .set({ amount: item.newAmount })
                .where(eq(expenseItemsTable.id, item.id));
        }

        console.log(
            `\n[STEP 4b] Recomputing total_amount for ${affectedExpenseIds.length} parent expenses...`
        );

        // Sum is unfiltered (includes soft-deleted and non-GST items) to
        // mirror how totalAmount was originally written at insert time.
        const sums = await tx
            .select({
                expenseId: expenseItemsTable.expenseId,
                total: sql<string>`COALESCE(SUM(${expenseItemsTable.amount}), 0)`,
            })
            .from(expenseItemsTable)
            .where(inArray(expenseItemsTable.expenseId, affectedExpenseIds))
            .groupBy(expenseItemsTable.expenseId);

        for (const { expenseId, total } of sums) {
            await tx
                .update(expenseTable)
                .set({ totalAmount: toFixed2(Number(total)) })
                .where(eq(expenseTable.id, expenseId));
        }
    });
}

async function fixGstAmounts(forceFlag: boolean): Promise<void> {
    console.log(SEPARATOR_LINE);
    console.log("FIX GST EXPENSE AMOUNTS");
    console.log(SEPARATOR_LINE);

    console.log("\n[STEP 1] Loading items where include_gst = true...");
    const items = await loadAffectedItems();
    console.log(`   Loaded ${items.length} items`);

    if (items.length === 0) {
        console.log("\nNothing to fix. Exiting.");
        return;
    }

    console.log("\n[STEP 2] Computing corrected amounts...");
    displaySummary(items, forceFlag);

    if (!forceFlag) {
        return;
    }

    console.log("\n[STEP 3] Starting transaction...");
    await applyFix(items);
    console.log("\n[STEP 4] Transaction committed successfully");

    console.log("\n" + SEPARATOR_LINE);
    console.log("FIX COMPLETE");
    console.log(SEPARATOR_LINE);
    console.log(`Items updated: ${items.length}`);
    console.log(
        `Parent expenses recomputed: ${new Set(items.map((i) => i.expenseId)).size}`
    );
    console.log(SEPARATOR_LINE);
}

const args = process.argv.slice(2);
const forceFlag = args.includes("--force") || args.includes("-f");

fixGstAmounts(forceFlag).catch((error) => {
    console.error("\nTransaction rolled back due to error:", error);
    process.exit(1);
});
