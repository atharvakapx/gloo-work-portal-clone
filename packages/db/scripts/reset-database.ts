#!/usr/bin/env tsx

import { DB_ENV } from "@gloo-work-portal/env/db";
import { Pool } from "pg";

async function resetDatabase() {
    const pool = new Pool({
        connectionString: DB_ENV.DATABASE_URL,
    });

    try {
        console.log("🚨 WARNING: This will completely reset the database!");
        console.log(
            "🗑️  All tables, indexes, constraints, and data will be PERMANENTLY deleted."
        );
        console.log("⏳ Starting database reset...\n");

        // Get all table names
        console.log("[STEP 1] Getting all table names...");
        const tablesResult = await pool.query(`
            SELECT tablename 
            FROM pg_tables 
            WHERE schemaname = 'public'
        `);

        const tables = tablesResult.rows.map((row) => row.tablename);
        console.log(`   Found ${tables.length} tables: ${tables.join(", ")}`);

        if (tables.length === 0) {
            console.log("✅ No tables found - database is already empty");
            return;
        }

        // Drop all tables with CASCADE to handle dependencies
        console.log("\n[STEP 2] Dropping all tables...");
        for (const table of tables) {
            try {
                await pool.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
                console.log(`   ✅ Dropped table: ${table}`);
            } catch (error) {
                console.error(`   ❌ Error dropping table ${table}:`, error);
            }
        }

        // Drop all sequences
        console.log("\n[STEP 3] Dropping all sequences...");
        const sequencesResult = await pool.query(`
            SELECT sequencename 
            FROM pg_sequences 
            WHERE schemaname = 'public'
        `);

        const sequences = sequencesResult.rows.map((row) => row.sequencename);
        console.log(`   Found ${sequences.length} sequences`);

        for (const sequence of sequences) {
            try {
                await pool.query(
                    `DROP SEQUENCE IF EXISTS "${sequence}" CASCADE`
                );
                console.log(`   ✅ Dropped sequence: ${sequence}`);
            } catch (error) {
                console.error(
                    `   ❌ Error dropping sequence ${sequence}:`,
                    error
                );
            }
        }

        // Drop all custom types
        console.log("\n[STEP 4] Dropping all custom types...");
        const typesResult = await pool.query(`
            SELECT typname 
            FROM pg_type 
            WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
            AND typtype = 'e'  -- enum types
        `);

        const types = typesResult.rows.map((row) => row.typname);
        console.log(`   Found ${types.length} custom types`);

        for (const type of types) {
            try {
                await pool.query(`DROP TYPE IF EXISTS "${type}" CASCADE`);
                console.log(`   ✅ Dropped type: ${type}`);
            } catch (error) {
                console.error(`   ❌ Error dropping type ${type}:`, error);
            }
        }

        // Drop all functions
        console.log("\n[STEP 5] Dropping all functions...");
        const functionsResult = await pool.query(`
            SELECT proname, oidvectortypes(proargtypes) as argtypes
            FROM pg_proc 
            WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
        `);

        const functions = functionsResult.rows;
        console.log(`   Found ${functions.length} functions`);

        for (const func of functions) {
            try {
                await pool.query(
                    `DROP FUNCTION IF EXISTS "${func.proname}"(${func.argtypes}) CASCADE`
                );
                console.log(`   ✅ Dropped function: ${func.proname}`);
            } catch (error) {
                console.error(
                    `   ❌ Error dropping function ${func.proname}:`,
                    error
                );
            }
        }

        // Clean up migration tracking (drizzle)
        console.log("\n[STEP 6] Cleaning up migration tracking...");
        try {
            await pool.query(
                `DROP TABLE IF EXISTS "__drizzle_migrations" CASCADE`
            );
            console.log("   ✅ Dropped migration tracking table");
        } catch (error) {
            console.log("   ℹ️  No migration tracking table found", error);
        }

        // Final verification
        console.log("\n[STEP 7] Verifying database is clean...");
        const finalTablesResult = await pool.query(`
            SELECT tablename 
            FROM pg_tables 
            WHERE schemaname = 'public'
        `);

        const remainingTables = finalTablesResult.rows.map(
            (row) => row.tablename
        );

        if (remainingTables.length === 0) {
            console.log("   ✅ Database is completely clean");
        } else {
            console.log(
                `   ⚠️  Warning: ${remainingTables.length} tables remain: ${remainingTables.join(", ")}`
            );
        }

        console.log("\n" + "=".repeat(60));
        console.log("🎉 DATABASE RESET COMPLETE!");
        console.log("💡 Next steps:");
        console.log("   1. Run: pnpm db:push (to recreate tables from schema)");
        console.log(
            "   2. Run: cd apps/api && pnpm run import:data (to populate data)"
        );
        console.log(
            "   OR: pnpm db:migrate (if using migrations instead of push)"
        );
        console.log("=".repeat(60));
    } catch (error) {
        console.error("\n❌ Database reset failed:", error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

// Confirmation prompt
const args = process.argv.slice(2);
const forceFlag = args.includes("--force") || args.includes("-f");

if (!forceFlag) {
    console.log("🚨 DANGER: This will completely wipe your database!");
    console.log("📋 This will delete:");
    console.log("   • All tables and their data");
    console.log("   • All indexes and constraints");
    console.log("   • All sequences and custom types");
    console.log("   • All functions and procedures");
    console.log("   • Migration history");
    console.log("\n⚠️  This action CANNOT be undone!");
    console.log("\n🔐 To proceed, run with --force flag:");
    console.log("   pnpm db:reset --force");
    console.log("\n🛡️  To be extra safe, backup your database first!");
    process.exit(0);
}

resetDatabase().catch((error) => {
    console.error("Unexpected error:", error);
    process.exit(1);
});
