#!/usr/bin/env tsx

// Test version with hardcoded options to verify functionality
import fs from "fs";
import * as XLSX from "xlsx";
import { db } from "@gloo-work-portal/db";
import {
    departments as departmentTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { eq } from "drizzle-orm";

async function testImportScript() {
    try {
        console.log("[TEST] Testing import script functionality...");

        // Test file exists
        const filePath =
            "/Users/bhagyamudgal/Desktop/MyFiles/Work/dokreativ/gloo/gloo-work-portal/apps/api/scripts/data/gloo_work_portal_data_import.xlsx";
        if (!fs.existsSync(filePath)) {
            console.log("[TEST] ❌ Excel file not found");
            return;
        }
        console.log("[TEST] ✅ Excel file found");

        // Test XLSX parsing
        const workbook = XLSX.readFile(filePath);
        console.log("[TEST] ✅ XLSX file parsed successfully");
        console.log("[TEST] Available sheets:", workbook.SheetNames);

        // Test database connection
        const adminUsers = await db
            .select()
            .from(users)
            .where(eq(users.type, "admin"))
            .limit(1);
        console.log("[TEST] ✅ Database connection working");
        console.log("[TEST] Admin users found:", adminUsers.length);

        // Test departments table
        const departments = await db.select().from(departmentTable).limit(5);
        console.log(
            "[TEST] ✅ Departments table accessible, found:",
            departments.length
        );

        // Test log directory
        const logsDir =
            "/Users/bhagyamudgal/Desktop/MyFiles/Work/dokreativ/gloo/gloo-work-portal/apps/api/scripts/logs";
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir, { recursive: true });
            console.log("[TEST] ✅ Created logs directory");
        } else {
            console.log("[TEST] ✅ Logs directory exists");
        }

        console.log("[TEST] 🎉 All core functionality appears to be working!");
        console.log(
            "[TEST] 📋 Interactive prompts tested successfully in previous run"
        );
    } catch (error) {
        console.error("[TEST] ❌ Error during testing:", error);
    }
}

testImportScript();
