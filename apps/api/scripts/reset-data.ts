#!/usr/bin/env tsx

import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import type { User } from "@gloo-work-portal/db/types";
import { eq, sql } from "drizzle-orm";

const TABLES_TO_SKIP = ["__drizzle_migrations"];
const SEPARATOR_WIDTH = 60;
const SEPARATOR_LINE = "=".repeat(SEPARATOR_WIDTH);
const SEPARATOR_DASH = "-".repeat(SEPARATOR_WIDTH);

function isValidTableName(tableName: string): boolean {
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName);
}

async function getAllTables(): Promise<string[]> {
    const result = await db.execute<{ tablename: string }>(sql`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    `);
    return result.rows.map((row) => row.tablename);
}

async function getAdminUsers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.type, USER_TYPES.ADMIN));
}

function displayDryRunSummary(
    tablesToTruncate: string[],
    adminUsers: User[]
): void {
    console.log("\n" + SEPARATOR_DASH);
    console.log("DRY RUN - No changes will be made");
    console.log(SEPARATOR_DASH);
    console.log("\nTables that would be truncated:");
    for (const table of tablesToTruncate) {
        console.log(`   - ${table}`);
    }
    console.log(`\nAdmin users that would be preserved:`);
    for (const admin of adminUsers) {
        console.log(`   - ${admin.name} (${admin.email})`);
    }
    console.log("\nTo execute this reset, run with --force flag:");
    console.log("   pnpm tsx apps/api/scripts/reset-data.ts --force");
    console.log("\n" + SEPARATOR_LINE);
}

function displayCompletionSummary(
    tableCount: number,
    adminCount: number
): void {
    console.log("\n" + SEPARATOR_LINE);
    console.log("DATA RESET COMPLETE");
    console.log(SEPARATOR_LINE);
    console.log(`Tables truncated: ${tableCount}`);
    console.log(`Admin users preserved: ${adminCount}`);
    console.log("\nNext steps:");
    console.log(
        "   1. Run: cd apps/api && pnpm run import:data (to re-import data)"
    );
    console.log("   2. Or manually add data as needed");
    console.log(SEPARATOR_LINE);
}

async function resetData(forceFlag: boolean) {
    try {
        console.log(SEPARATOR_LINE);
        console.log("DATABASE DATA RESET (Preserving Admin Users)");
        console.log(SEPARATOR_LINE);

        // Step 1: Get admin users
        console.log("\n[STEP 1] Checking for admin users...");
        const adminUsers = await getAdminUsers();

        if (adminUsers.length === 0) {
            console.log(
                "   No admin users found in database. Aborting to prevent data loss."
            );
            console.log(
                `   Create at least one admin user (type = '${USER_TYPES.ADMIN}') before running this script.`
            );
            process.exit(1);
        }

        console.log(`   Found ${adminUsers.length} admin user(s):`);
        for (const admin of adminUsers) {
            console.log(`   - ${admin.name} (${admin.email})`);
        }

        // Step 2: Get all tables
        console.log("\n[STEP 2] Getting all tables...");
        const allTables = await getAllTables();
        const invalidTables = allTables.filter(
            (table) => !isValidTableName(table)
        );
        if (invalidTables.length > 0) {
            console.error(
                `   Error: Found invalid table names: ${invalidTables.join(", ")}`
            );
            process.exit(1);
        }
        const tablesToTruncate = allTables.filter(
            (table) => !TABLES_TO_SKIP.includes(table)
        );

        console.log(`   Found ${allTables.length} tables total`);
        console.log(
            `   Will truncate ${tablesToTruncate.length} tables (skipping: ${TABLES_TO_SKIP.join(", ")})`
        );

        // Dry run mode - show what would happen
        if (!forceFlag) {
            displayDryRunSummary(tablesToTruncate, adminUsers);
            return;
        }

        // Step 3-7: Execute in transaction
        console.log("\n[STEP 3] Starting transaction...");

        await db.transaction(async (tx) => {
            // Step 4: Truncate all tables
            console.log("\n[STEP 4] Truncating tables...");
            const tableList = tablesToTruncate.map((t) => `"${t}"`).join(", ");
            await tx.execute(
                sql.raw(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`)
            );
            console.log(`   Truncated ${tablesToTruncate.length} tables`);

            // Step 5: Re-insert admin users
            console.log("\n[STEP 5] Re-inserting admin users...");
            for (const admin of adminUsers) {
                await tx.insert(users).values(admin);
                console.log(`   Restored: ${admin.name} (${admin.email})`);
            }

            // Step 6: Verify admin users
            console.log("\n[STEP 6] Verifying admin users...");
            const verifiedAdmins = await tx
                .select()
                .from(users)
                .where(eq(users.type, USER_TYPES.ADMIN));

            if (verifiedAdmins.length !== adminUsers.length) {
                throw new Error(
                    `Admin count mismatch: expected ${adminUsers.length}, got ${verifiedAdmins.length}`
                );
            }

            console.log(
                `   Verified ${verifiedAdmins.length} admin user(s) restored`
            );
        });

        // Step 7: Transaction committed automatically if no error
        console.log("\n[STEP 7] Transaction committed successfully");

        const verifiedCount = (await getAdminUsers()).length;
        displayCompletionSummary(tablesToTruncate.length, verifiedCount);
    } catch (error) {
        console.error("\nTransaction rolled back due to error:", error);
        process.exit(1);
    }
}

// Parse arguments
const args = process.argv.slice(2);
const forceFlag = args.includes("--force") || args.includes("-f");

resetData(forceFlag).catch((error) => {
    console.error("Unexpected error:", error);
    process.exit(1);
});
