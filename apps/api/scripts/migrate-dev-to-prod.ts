#!/usr/bin/env tsx

import {
    GetObjectCommand,
    HeadObjectCommand,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";
import {
    accounts,
    appAccessTable,
    blockOutDateTable,
    clientContactsTable,
    clientTable,
    departmentTable,
    departmentUserTable,
    leadLogsTable,
    leadTable,
    leaveApplicationTable,
    leaveBalanceAdjustmentTable,
    leaveBalanceTable,
    leaveDocumentTable,
    leaveSettingsTable,
    passwordAccessTable,
    passwordCategoryTable,
    passwordTable,
    publicHolidayTable,
    recurrencePatternTable,
    teamRuleSectionTable,
    timeEntryTable,
    uploadTable,
    userManagerTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { confirm } from "@inquirer/prompts";
import { inArray, isNotNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { fileURLToPath } from "url";
import XLSX from "xlsx";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOGS_DIR = path.join(__dirname, "logs");
const DATA_DIR = path.join(__dirname, "data");
const SCRIPT_NAME = "migrate-dev-to-prod";
const DRY_RUN_FLAG = "--dry-run";
const BATCH_SIZE = 100;

const CSV_FILES = {
    passwordCategories: path.join(
        DATA_DIR,
        "gloo_work_portal_pubc_password_categories.csv"
    ),
    passwords: path.join(DATA_DIR, "gloo_work_portal_public_passwords.csv"),
    passwordAccess: path.join(
        DATA_DIR,
        "gloo_work_portal_public_password_access.csv"
    ),
} as const;

if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
}

// --- Types ---

type MigrationSummary = {
    table: string;
    count: number;
};

type DbClient = {
    db: NodePgDatabase;
    pool: Pool;
};

type MigrationEnv = {
    devDbUrl: string;
    prodDbUrl: string;
    devS3AccessKeyId: string;
    devS3SecretAccessKey: string;
    prodS3AccessKeyId: string;
    prodS3SecretAccessKey: string;
    s3Endpoint: string;
    s3Region: string;
    devBucket: string;
    prodBucket: string;
};

type DevData = {
    users: (typeof users.$inferSelect)[];
    uploads: (typeof uploadTable.$inferSelect)[];
    accounts: (typeof accounts.$inferSelect)[];
    userManagers: (typeof userManagerTable.$inferSelect)[];
    appAccess: (typeof appAccessTable.$inferSelect)[];
    departments: (typeof departmentTable.$inferSelect)[];
    departmentUsers: (typeof departmentUserTable.$inferSelect)[];
    clients: (typeof clientTable.$inferSelect)[];
    clientContacts: (typeof clientContactsTable.$inferSelect)[];
    teamRuleSections: (typeof teamRuleSectionTable.$inferSelect)[];
    leads: (typeof leadTable.$inferSelect)[];
    leadLogs: (typeof leadLogsTable.$inferSelect)[];
    recurrencePatterns: (typeof recurrencePatternTable.$inferSelect)[];
    timeEntries: (typeof timeEntryTable.$inferSelect)[];
    leaveSettings: (typeof leaveSettingsTable.$inferSelect)[];
    publicHolidays: (typeof publicHolidayTable.$inferSelect)[];
    blockOutDates: (typeof blockOutDateTable.$inferSelect)[];
    leaveBalances: (typeof leaveBalanceTable.$inferSelect)[];
    leaveBalanceAdjustments: (typeof leaveBalanceAdjustmentTable.$inferSelect)[];
    leaveApplications: (typeof leaveApplicationTable.$inferSelect)[];
    leaveDocuments: (typeof leaveDocumentTable.$inferSelect)[];
    passwordCategories: (typeof passwordCategoryTable.$inferSelect)[];
    passwords: (typeof passwordTable.$inferSelect)[];
    passwordAccess: (typeof passwordAccessTable.$inferSelect)[];
};

// --- Logger ---

class Logger {
    private logStream: fs.WriteStream;

    constructor() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const logFile = path.join(LOGS_DIR, `${SCRIPT_NAME}-${timestamp}.log`);
        this.logStream = fs.createWriteStream(logFile, { flags: "a" });
    }

    log(message: string) {
        const timestamped = `[${new Date().toISOString()}] ${message}`;
        console.log(message);
        this.logStream.write(timestamped + "\n");
    }

    error(message: string, error?: unknown) {
        const errorMsg = error ? `${message} ${error}` : message;
        const timestamped = `[${new Date().toISOString()}] ERROR: ${errorMsg}`;
        console.error(message, error || "");
        this.logStream.write(timestamped + "\n");
    }

    close() {
        this.logStream.end();
    }
}

// --- Helpers ---

function parseArgs(): { dryRun: boolean } {
    return { dryRun: process.argv.includes(DRY_RUN_FLAG) };
}

const migrationEnvSchema = z.object({
    DEV_DATABASE_URL: z.string().min(1),
    PROD_DATABASE_URL: z.string().min(1),
    DEV_S3_ACCESS_KEY_ID: z.string().min(1),
    DEV_S3_SECRET_ACCESS_KEY: z.string().min(1),
    PROD_S3_ACCESS_KEY_ID: z.string().min(1),
    PROD_S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_ENDPOINT: z.string().min(1),
    S3_REGION: z.string().min(1),
    DEV_S3_BUCKET: z.string().min(1),
    PROD_S3_BUCKET: z.string().min(1),
});

function validateEnv(): MigrationEnv {
    const parsed = migrationEnvSchema.safeParse(process.env);
    if (!parsed.success) {
        const missing = parsed.error.issues
            .map((i) => i.path.join("."))
            .join(", ");
        throw new Error(`Missing or invalid env vars: ${missing}`);
    }
    return {
        devDbUrl: parsed.data.DEV_DATABASE_URL,
        prodDbUrl: parsed.data.PROD_DATABASE_URL,
        devS3AccessKeyId: parsed.data.DEV_S3_ACCESS_KEY_ID,
        devS3SecretAccessKey: parsed.data.DEV_S3_SECRET_ACCESS_KEY,
        prodS3AccessKeyId: parsed.data.PROD_S3_ACCESS_KEY_ID,
        prodS3SecretAccessKey: parsed.data.PROD_S3_SECRET_ACCESS_KEY,
        s3Endpoint: parsed.data.S3_ENDPOINT,
        s3Region: parsed.data.S3_REGION,
        devBucket: parsed.data.DEV_S3_BUCKET,
        prodBucket: parsed.data.PROD_S3_BUCKET,
    };
}

function createDbClient(connectionString: string): DbClient {
    const pool = new Pool({ connectionString });
    const db = drizzle({ client: pool });
    return { db, pool };
}

function createDevS3Client(env: MigrationEnv): S3Client {
    return new S3Client({
        region: env.s3Region,
        endpoint: env.s3Endpoint,
        credentials: {
            accessKeyId: env.devS3AccessKeyId,
            secretAccessKey: env.devS3SecretAccessKey,
        },
    });
}

function createProdS3Client(env: MigrationEnv): S3Client {
    return new S3Client({
        region: env.s3Region,
        endpoint: env.s3Endpoint,
        credentials: {
            accessKeyId: env.prodS3AccessKeyId,
            secretAccessKey: env.prodS3SecretAccessKey,
        },
    });
}

function getR2Key(key: string, isPublic: boolean): string {
    return isPublic ? `public/${key}` : `private/${key}`;
}

async function batchInsert<T extends Record<string, unknown>>(
    tx: NodePgDatabase,
    table: Parameters<NodePgDatabase["insert"]>[0],
    rows: T[]
): Promise<void> {
    if (rows.length === 0) return;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        await (tx.insert(table) as ReturnType<NodePgDatabase["insert"]>).values(
            batch as never
        );
    }
}

// --- CSV Reading ---

type CsvRow = Record<string, string>;

function readCsv(filePath: string): CsvRow[] {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) return [];
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return [];
    return XLSX.utils.sheet_to_json<CsvRow>(sheet, { raw: false });
}

function parseTimestamp(value: string | undefined): Date | null {
    if (!value || value === "") return null;
    return new Date(value);
}

function parseBool(value: string | undefined): boolean {
    return value === "true";
}

const FALLBACK_USER_EMAIL = "sid@likegloo.com";

function resolveUserId(
    csvUserId: string | undefined,
    validUserIds: Set<string>,
    fallbackUserId: string
): string {
    if (csvUserId && validUserIds.has(csvUserId)) return csvUserId;
    return fallbackUserId;
}

function readPasswordCategoriesCsv(
    validUserIds: Set<string>,
    fallbackUserId: string
): (typeof passwordCategoryTable.$inferSelect)[] {
    const rows = readCsv(CSV_FILES.passwordCategories);
    return rows.map((row) => ({
        createdAt: parseTimestamp(row.created_at) ?? new Date(),
        updatedAt: parseTimestamp(row.updated_at) ?? null,
        createdBy: resolveUserId(row.created_by, validUserIds, fallbackUserId),
        name: row.name!,
        isDeleted: parseBool(row.is_deleted),
    }));
}

function readPasswordsCsv(
    validUserIds: Set<string>,
    fallbackUserId: string
): (typeof passwordTable.$inferSelect)[] {
    const rows = readCsv(CSV_FILES.passwords);
    return rows.map((row) => ({
        id: row.id!,
        createdAt: parseTimestamp(row.created_at) ?? new Date(),
        updatedAt: parseTimestamp(row.updated_at) ?? null,
        createdBy: resolveUserId(row.created_by, validUserIds, fallbackUserId),
        name: row.name!,
        accessType: (row.access_type ?? "shared_to_all") as "shared_to_all",
        url: row.url!,
        username: row.username!,
        password: row.password ?? null,
        isPasswordRequired: parseBool(row.is_password_required),
        isDeleted: parseBool(row.is_deleted),
        twoFactor: row.two_factor || null,
        twoFactorDetails: row.two_factor_details || null,
        additionalNote: row.additional_note || null,
        category: row.category || null,
    }));
}

function readPasswordAccessCsv(
    validUserIds: Set<string>,
    fallbackUserId: string
): (typeof passwordAccessTable.$inferSelect)[] {
    const rows = readCsv(CSV_FILES.passwordAccess);
    return rows
        .filter((row) => validUserIds.has(row.user_id ?? "") && row.password_id)
        .map((row) => ({
            createdAt: parseTimestamp(row.created_at) ?? new Date(),
            updatedAt: parseTimestamp(row.updated_at) ?? null,
            passwordId: row.password_id!,
            userId: row.user_id!,
        }));
}

// --- Data Collection ---

async function collectReferencedUploadIds(
    devDb: NodePgDatabase
): Promise<Set<string>> {
    const ids = new Set<string>();

    const userImageIds = await devDb
        .select({ imageId: users.imageId })
        .from(users)
        .where(isNotNull(users.imageId));
    for (const row of userImageIds) {
        if (row.imageId) ids.add(row.imageId);
    }

    const leaveDocUploadIds = await devDb
        .select({ uploadId: leaveDocumentTable.uploadId })
        .from(leaveDocumentTable);
    for (const row of leaveDocUploadIds) {
        ids.add(row.uploadId);
    }

    const leadFileIds = await devDb
        .select({ fileId: leadTable.estimatedCostFileId })
        .from(leadTable)
        .where(isNotNull(leadTable.estimatedCostFileId));
    for (const row of leadFileIds) {
        if (row.fileId) ids.add(row.fileId);
    }

    return ids;
}

async function collectReferencedTimeEntryIds(
    devDb: NodePgDatabase
): Promise<Set<string>> {
    const ids = new Set<string>();

    const rows = await devDb
        .select({ timeEntryId: leaveApplicationTable.timeEntryId })
        .from(leaveApplicationTable)
        .where(isNotNull(leaveApplicationTable.timeEntryId));
    for (const row of rows) {
        if (row.timeEntryId) ids.add(row.timeEntryId);
    }

    return ids;
}

async function collectReferencedRecurrenceIds(
    timeEntries: (typeof timeEntryTable.$inferSelect)[]
): Promise<Set<string>> {
    const ids = new Set<string>();
    for (const entry of timeEntries) {
        if (entry.recurrencePatternId) ids.add(entry.recurrencePatternId);
    }
    return ids;
}

// --- Read Dev Data ---

async function readDevData(
    devDb: NodePgDatabase,
    logger: Logger
): Promise<DevData> {
    logger.log("Reading data from dev database...\n");

    const allUsers = await devDb.select().from(users);
    logger.log(`  users: ${allUsers.length}`);

    const uploadIds = await collectReferencedUploadIds(devDb);
    const referencedUploads =
        uploadIds.size > 0
            ? await devDb
                  .select()
                  .from(uploadTable)
                  .where(inArray(uploadTable.id, [...uploadIds]))
            : [];
    logger.log(
        `  uploads (referenced): ${referencedUploads.length} of ${uploadIds.size} references`
    );

    const allAccounts = await devDb.select().from(accounts);
    logger.log(`  accounts: ${allAccounts.length}`);

    const allUserManagers = await devDb.select().from(userManagerTable);
    logger.log(`  userManagers: ${allUserManagers.length}`);

    const allAppAccess = await devDb.select().from(appAccessTable);
    logger.log(`  appAccess: ${allAppAccess.length}`);

    const allDepartments = await devDb.select().from(departmentTable);
    logger.log(`  departments: ${allDepartments.length}`);

    const allDepartmentUsers = await devDb.select().from(departmentUserTable);
    logger.log(`  departmentUsers: ${allDepartmentUsers.length}`);

    const allClients = await devDb.select().from(clientTable);
    logger.log(`  clients: ${allClients.length}`);

    const allClientContacts = await devDb.select().from(clientContactsTable);
    logger.log(`  clientContacts: ${allClientContacts.length}`);

    const allTeamRuleSections = await devDb.select().from(teamRuleSectionTable);
    logger.log(`  teamRuleSections: ${allTeamRuleSections.length}`);

    const allLeads = await devDb.select().from(leadTable);
    logger.log(`  leads: ${allLeads.length}`);

    const allLeadLogs = await devDb.select().from(leadLogsTable);
    logger.log(`  leadLogs: ${allLeadLogs.length}`);

    const timeEntryIds = await collectReferencedTimeEntryIds(devDb);
    const referencedTimeEntries =
        timeEntryIds.size > 0
            ? await devDb
                  .select()
                  .from(timeEntryTable)
                  .where(inArray(timeEntryTable.id, [...timeEntryIds]))
            : [];
    logger.log(
        `  timeEntries (leave-referenced): ${referencedTimeEntries.length}`
    );

    const recurrenceIds = await collectReferencedRecurrenceIds(
        referencedTimeEntries
    );
    const referencedRecurrencePatterns =
        recurrenceIds.size > 0
            ? await devDb
                  .select()
                  .from(recurrencePatternTable)
                  .where(inArray(recurrencePatternTable.id, [...recurrenceIds]))
            : [];
    logger.log(
        `  recurrencePatterns (referenced): ${referencedRecurrencePatterns.length}`
    );

    const allLeaveSettings = await devDb.select().from(leaveSettingsTable);
    logger.log(`  leaveSettings: ${allLeaveSettings.length}`);

    const allPublicHolidays = await devDb.select().from(publicHolidayTable);
    logger.log(`  publicHolidays: ${allPublicHolidays.length}`);

    const allBlockOutDates = await devDb.select().from(blockOutDateTable);
    logger.log(`  blockOutDates: ${allBlockOutDates.length}`);

    const allLeaveBalances = await devDb.select().from(leaveBalanceTable);
    logger.log(`  leaveBalances: ${allLeaveBalances.length}`);

    const allLeaveBalanceAdjustments = await devDb
        .select()
        .from(leaveBalanceAdjustmentTable);
    logger.log(
        `  leaveBalanceAdjustments: ${allLeaveBalanceAdjustments.length}`
    );

    const allLeaveApplications = await devDb
        .select()
        .from(leaveApplicationTable);
    logger.log(`  leaveApplications: ${allLeaveApplications.length}`);

    const allLeaveDocuments = await devDb.select().from(leaveDocumentTable);
    logger.log(`  leaveDocuments: ${allLeaveDocuments.length}`);

    logger.log("\nReading password data from CSV files...\n");

    const validUserIds = new Set(allUsers.map((u) => u.id));
    const fallbackUser = allUsers.find((u) => u.email === FALLBACK_USER_EMAIL);
    if (!fallbackUser) {
        throw new Error(
            `Fallback user ${FALLBACK_USER_EMAIL} not found in dev users`
        );
    }
    const fallbackUserId = fallbackUser.id;
    logger.log(
        `  Fallback user for CSV: ${FALLBACK_USER_EMAIL} (${fallbackUserId})`
    );

    const csvPasswordCategories = readPasswordCategoriesCsv(
        validUserIds,
        fallbackUserId
    );
    logger.log(`  passwordCategories (CSV): ${csvPasswordCategories.length}`);

    const csvPasswords = readPasswordsCsv(validUserIds, fallbackUserId);
    logger.log(`  passwords (CSV): ${csvPasswords.length}`);

    const csvPasswordAccess = readPasswordAccessCsv(
        validUserIds,
        fallbackUserId
    );
    logger.log(`  passwordAccess (CSV): ${csvPasswordAccess.length}`);

    logger.log("");

    return {
        users: allUsers,
        uploads: referencedUploads,
        accounts: allAccounts,
        userManagers: allUserManagers,
        appAccess: allAppAccess,
        departments: allDepartments,
        departmentUsers: allDepartmentUsers,
        clients: allClients,
        clientContacts: allClientContacts,
        teamRuleSections: allTeamRuleSections,
        leads: allLeads,
        leadLogs: allLeadLogs,
        recurrencePatterns: referencedRecurrencePatterns,
        timeEntries: referencedTimeEntries,
        leaveSettings: allLeaveSettings,
        publicHolidays: allPublicHolidays,
        blockOutDates: allBlockOutDates,
        leaveBalances: allLeaveBalances,
        leaveBalanceAdjustments: allLeaveBalanceAdjustments,
        leaveApplications: allLeaveApplications,
        leaveDocuments: allLeaveDocuments,
        passwordCategories: csvPasswordCategories,
        passwords: csvPasswords,
        passwordAccess: csvPasswordAccess,
    };
}

// --- Display Summary ---

function displaySummary(data: DevData, logger: Logger) {
    const summaries: MigrationSummary[] = [
        { table: "users", count: data.users.length },
        { table: "uploads (referenced)", count: data.uploads.length },
        { table: "accounts", count: data.accounts.length },
        { table: "userManagers", count: data.userManagers.length },
        { table: "appAccess", count: data.appAccess.length },
        { table: "departments", count: data.departments.length },
        { table: "departmentUsers", count: data.departmentUsers.length },
        { table: "clients", count: data.clients.length },
        { table: "clientContacts", count: data.clientContacts.length },
        { table: "teamRuleSections", count: data.teamRuleSections.length },
        { table: "leads", count: data.leads.length },
        { table: "leadLogs", count: data.leadLogs.length },
        {
            table: "recurrencePatterns (referenced)",
            count: data.recurrencePatterns.length,
        },
        {
            table: "timeEntries (leave-referenced)",
            count: data.timeEntries.length,
        },
        { table: "leaveSettings", count: data.leaveSettings.length },
        { table: "publicHolidays", count: data.publicHolidays.length },
        { table: "blockOutDates", count: data.blockOutDates.length },
        { table: "leaveBalances", count: data.leaveBalances.length },
        {
            table: "leaveBalanceAdjustments",
            count: data.leaveBalanceAdjustments.length,
        },
        {
            table: "leaveApplications",
            count: data.leaveApplications.length,
        },
        { table: "leaveDocuments", count: data.leaveDocuments.length },
        {
            table: "passwordCategories (CSV)",
            count: data.passwordCategories.length,
        },
        { table: "passwords (CSV)", count: data.passwords.length },
        { table: "passwordAccess (CSV)", count: data.passwordAccess.length },
    ];

    const totalRows = summaries.reduce((sum, s) => sum + s.count, 0);

    logger.log("=== Migration Summary ===\n");
    logger.log(`${"Table".padEnd(40)} | ${"Rows".padStart(6)}`);
    logger.log(`${"-".repeat(40)}-|-${"-".repeat(6)}`);
    for (const s of summaries) {
        logger.log(`${s.table.padEnd(40)} | ${String(s.count).padStart(6)}`);
    }
    logger.log(`${"-".repeat(40)}-|-${"-".repeat(6)}`);
    logger.log(`${"TOTAL".padEnd(40)} | ${String(totalRows).padStart(6)}`);
    logger.log("");
}

// --- Write to Prod ---

async function writeToProd(
    prodDb: NodePgDatabase,
    data: DevData,
    logger: Logger
): Promise<void> {
    logger.log("Writing data to production database...\n");

    await prodDb.transaction(async (tx) => {
        // 1. users (sanitize google tokens)
        const sanitizedUsers = data.users.map((u) => ({
            ...u,
            googleAccessToken: null,
            googleRefreshToken: null,
        }));
        await batchInsert(tx, users, sanitizedUsers);
        logger.log(`  [1/24] users: ${data.users.length} rows inserted`);

        // 2. uploads
        await batchInsert(tx, uploadTable, data.uploads);
        logger.log(`  [2/24] uploads: ${data.uploads.length} rows inserted`);

        // 3. accounts
        await batchInsert(tx, accounts, data.accounts);
        logger.log(`  [3/24] accounts: ${data.accounts.length} rows inserted`);

        // 4. userManagers
        await batchInsert(tx, userManagerTable, data.userManagers);
        logger.log(
            `  [4/24] userManagers: ${data.userManagers.length} rows inserted`
        );

        // 5. appAccess
        await batchInsert(tx, appAccessTable, data.appAccess);
        logger.log(
            `  [5/24] appAccess: ${data.appAccess.length} rows inserted`
        );

        // 6. departments
        await batchInsert(tx, departmentTable, data.departments);
        logger.log(
            `  [6/24] departments: ${data.departments.length} rows inserted`
        );

        // 7. departmentUsers
        await batchInsert(tx, departmentUserTable, data.departmentUsers);
        logger.log(
            `  [7/24] departmentUsers: ${data.departmentUsers.length} rows inserted`
        );

        // 8. clients
        await batchInsert(tx, clientTable, data.clients);
        logger.log(`  [8/24] clients: ${data.clients.length} rows inserted`);

        // 9. clientContacts
        await batchInsert(tx, clientContactsTable, data.clientContacts);
        logger.log(
            `  [9/24] clientContacts: ${data.clientContacts.length} rows inserted`
        );

        // 10. teamRuleSections
        await batchInsert(tx, teamRuleSectionTable, data.teamRuleSections);
        logger.log(
            `  [10/24] teamRuleSections: ${data.teamRuleSections.length} rows inserted`
        );

        // 11. passwordCategories (from CSV)
        await batchInsert(tx, passwordCategoryTable, data.passwordCategories);
        logger.log(
            `  [11/24] passwordCategories: ${data.passwordCategories.length} rows inserted`
        );

        // 12. passwords (from CSV)
        await batchInsert(tx, passwordTable, data.passwords);
        logger.log(
            `  [12/24] passwords: ${data.passwords.length} rows inserted`
        );

        // 13. passwordAccess (from CSV)
        await batchInsert(tx, passwordAccessTable, data.passwordAccess);
        logger.log(
            `  [13/24] passwordAccess: ${data.passwordAccess.length} rows inserted`
        );

        // 14. leads
        await batchInsert(tx, leadTable, data.leads);
        logger.log(`  [14/24] leads: ${data.leads.length} rows inserted`);

        // 15. leadLogs
        await batchInsert(tx, leadLogsTable, data.leadLogs);
        logger.log(`  [15/24] leadLogs: ${data.leadLogs.length} rows inserted`);

        // 16. recurrencePatterns
        await batchInsert(tx, recurrencePatternTable, data.recurrencePatterns);
        logger.log(
            `  [16/24] recurrencePatterns: ${data.recurrencePatterns.length} rows inserted`
        );

        // 17. timeEntries (sanitize projectId and taskId)
        const sanitizedTimeEntries = data.timeEntries.map((te) => ({
            ...te,
            projectId: null,
            taskId: null,
        }));
        await batchInsert(tx, timeEntryTable, sanitizedTimeEntries);
        logger.log(
            `  [17/24] timeEntries: ${data.timeEntries.length} rows inserted`
        );

        // 18. leaveSettings
        await batchInsert(tx, leaveSettingsTable, data.leaveSettings);
        logger.log(
            `  [18/24] leaveSettings: ${data.leaveSettings.length} rows inserted`
        );

        // 19. publicHolidays
        await batchInsert(tx, publicHolidayTable, data.publicHolidays);
        logger.log(
            `  [19/24] publicHolidays: ${data.publicHolidays.length} rows inserted`
        );

        // 20. blockOutDates
        await batchInsert(tx, blockOutDateTable, data.blockOutDates);
        logger.log(
            `  [20/24] blockOutDates: ${data.blockOutDates.length} rows inserted`
        );

        // 21. leaveBalances
        await batchInsert(tx, leaveBalanceTable, data.leaveBalances);
        logger.log(
            `  [21/24] leaveBalances: ${data.leaveBalances.length} rows inserted`
        );

        // 22. leaveBalanceAdjustments
        await batchInsert(
            tx,
            leaveBalanceAdjustmentTable,
            data.leaveBalanceAdjustments
        );
        logger.log(
            `  [22/24] leaveBalanceAdjustments: ${data.leaveBalanceAdjustments.length} rows inserted`
        );

        // 23. leaveApplications
        await batchInsert(tx, leaveApplicationTable, data.leaveApplications);
        logger.log(
            `  [23/24] leaveApplications: ${data.leaveApplications.length} rows inserted`
        );

        // 24. leaveDocuments
        await batchInsert(tx, leaveDocumentTable, data.leaveDocuments);
        logger.log(
            `  [24/24] leaveDocuments: ${data.leaveDocuments.length} rows inserted`
        );
    });

    logger.log("\nDatabase migration committed successfully.\n");
}

// --- R2 File Migration ---

async function migrateR2Files(
    data: DevData,
    devS3Client: S3Client,
    prodS3Client: S3Client,
    devBucket: string,
    prodBucket: string,
    dryRun: boolean,
    logger: Logger
): Promise<void> {
    if (data.uploads.length === 0) {
        logger.log("No files to migrate.\n");
        return;
    }

    logger.log(
        `${dryRun ? "[DRY RUN] Verifying" : "Copying"} ${data.uploads.length} files from R2...\n`
    );

    let succeeded = 0;
    let failed = 0;
    const failures: string[] = [];

    for (let i = 0; i < data.uploads.length; i++) {
        const upload = data.uploads[i]!;
        const fullKey = getR2Key(upload.key, upload.isPublic);

        try {
            if (dryRun) {
                await devS3Client.send(
                    new HeadObjectCommand({
                        Bucket: devBucket,
                        Key: fullKey,
                    })
                );
                logger.log(
                    `  [${i + 1}/${data.uploads.length}] EXISTS: ${fullKey}`
                );
            } else {
                const getResponse = await devS3Client.send(
                    new GetObjectCommand({
                        Bucket: devBucket,
                        Key: fullKey,
                    })
                );

                const body = await getResponse.Body?.transformToByteArray();
                if (!body) {
                    throw new Error("Empty response body");
                }

                await prodS3Client.send(
                    new PutObjectCommand({
                        Bucket: prodBucket,
                        Key: fullKey,
                        Body: body,
                        ContentType: upload.fileType,
                    })
                );
                logger.log(
                    `  [${i + 1}/${data.uploads.length}] COPIED: ${fullKey}`
                );
            }
            succeeded++;
        } catch (error) {
            failed++;
            const msg = error instanceof Error ? error.message : String(error);
            failures.push(`${fullKey}: ${msg}`);
            logger.error(
                `  [${i + 1}/${data.uploads.length}] FAILED: ${fullKey}`,
                error
            );
        }
    }

    logger.log(
        `\nR2 migration: ${succeeded} succeeded, ${failed} failed out of ${data.uploads.length} total.`
    );

    if (failures.length > 0) {
        logger.log("\nFailed files:");
        for (const f of failures) {
            logger.log(`  - ${f}`);
        }
    }
    logger.log("");
}

// --- Verification ---

async function verifyMigration(
    prodDb: NodePgDatabase,
    data: DevData,
    logger: Logger
): Promise<boolean> {
    logger.log("=== Verification ===\n");

    const checks: { name: string; expected: number; tableSql: string }[] = [
        { name: "users", expected: data.users.length, tableSql: "users" },
        {
            name: "uploads",
            expected: data.uploads.length,
            tableSql: "uploads",
        },
        {
            name: "accounts",
            expected: data.accounts.length,
            tableSql: "accounts",
        },
        {
            name: "userManagers",
            expected: data.userManagers.length,
            tableSql: "user_managers",
        },
        {
            name: "appAccess",
            expected: data.appAccess.length,
            tableSql: "app_access",
        },
        {
            name: "departments",
            expected: data.departments.length,
            tableSql: "departments",
        },
        {
            name: "departmentUsers",
            expected: data.departmentUsers.length,
            tableSql: "department_users",
        },
        {
            name: "clients",
            expected: data.clients.length,
            tableSql: "clients",
        },
        {
            name: "clientContacts",
            expected: data.clientContacts.length,
            tableSql: "client_contacts",
        },
        {
            name: "teamRuleSections",
            expected: data.teamRuleSections.length,
            tableSql: "team_rule_sections",
        },
        { name: "leads", expected: data.leads.length, tableSql: "leads" },
        {
            name: "leadLogs",
            expected: data.leadLogs.length,
            tableSql: "lead_logs",
        },
        {
            name: "recurrencePatterns",
            expected: data.recurrencePatterns.length,
            tableSql: "recurrence_patterns",
        },
        {
            name: "timeEntries",
            expected: data.timeEntries.length,
            tableSql: "time_entries",
        },
        {
            name: "leaveSettings",
            expected: data.leaveSettings.length,
            tableSql: "leave_settings",
        },
        {
            name: "publicHolidays",
            expected: data.publicHolidays.length,
            tableSql: "public_holidays",
        },
        {
            name: "blockOutDates",
            expected: data.blockOutDates.length,
            tableSql: "block_out_dates",
        },
        {
            name: "leaveBalances",
            expected: data.leaveBalances.length,
            tableSql: "leave_balances",
        },
        {
            name: "leaveBalanceAdjustments",
            expected: data.leaveBalanceAdjustments.length,
            tableSql: "leave_balance_adjustments",
        },
        {
            name: "leaveApplications",
            expected: data.leaveApplications.length,
            tableSql: "leave_applications",
        },
        {
            name: "leaveDocuments",
            expected: data.leaveDocuments.length,
            tableSql: "leave_documents",
        },
        {
            name: "passwordCategories",
            expected: data.passwordCategories.length,
            tableSql: "password_categories",
        },
        {
            name: "passwords",
            expected: data.passwords.length,
            tableSql: "passwords",
        },
        {
            name: "passwordAccess",
            expected: data.passwordAccess.length,
            tableSql: "password_access",
        },
    ];

    let allMatch = true;

    for (const check of checks) {
        const result = await prodDb.execute(
            sql.raw(`SELECT COUNT(*) as count FROM ${check.tableSql}`)
        );
        const actual = Number(result.rows[0]?.count ?? 0);
        const status = actual === check.expected ? "OK" : "MISMATCH";

        if (actual !== check.expected) {
            allMatch = false;
        }

        logger.log(
            `  ${check.name}: expected ${check.expected}, got ${actual} -- ${status}`
        );
    }

    logger.log(
        allMatch
            ? "\nAll counts match. Migration verified.\n"
            : "\nSome counts do not match. Please investigate.\n"
    );

    return allMatch;
}

// --- Main ---

async function main() {
    const logger = new Logger();
    const startTime = Date.now();
    const { dryRun } = parseArgs();

    if (dryRun) {
        logger.log(`=== ${SCRIPT_NAME} [DRY RUN] ===\n`);
    } else {
        logger.log(`=== ${SCRIPT_NAME} ===\n`);
    }

    let devClient: DbClient | null = null;
    let prodClient: DbClient | null = null;

    try {
        const env = validateEnv();
        logger.log("Environment validated.\n");

        devClient = createDbClient(env.devDbUrl);
        await devClient.db.execute(sql`SELECT 1`);
        logger.log("Connected to DEV database.");

        prodClient = createDbClient(env.prodDbUrl);
        await prodClient.db.execute(sql`SELECT 1`);
        logger.log("Connected to PROD database.\n");

        const data = await readDevData(devClient.db, logger);
        displaySummary(data, logger);

        if (dryRun) {
            const devS3 = createDevS3Client(env);
            const prodS3 = createProdS3Client(env);
            await migrateR2Files(
                data,
                devS3,
                prodS3,
                env.devBucket,
                env.prodBucket,
                true,
                logger
            );
            logger.log("DRY RUN complete. No data was written to production.");
            return;
        }

        const shouldProceed = await confirm({
            message:
                "Proceed with writing to production database? This cannot be undone.",
            default: false,
        });

        if (!shouldProceed) {
            logger.log("Migration cancelled by user.");
            return;
        }

        await writeToProd(prodClient.db, data, logger);

        const devS3 = createDevS3Client(env);
        const prodS3 = createProdS3Client(env);
        await migrateR2Files(
            data,
            devS3,
            prodS3,
            env.devBucket,
            env.prodBucket,
            false,
            logger
        );

        await verifyMigration(prodClient.db, data, logger);

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        logger.log(`Migration completed in ${duration}s.`);
    } catch (error) {
        logger.error("Migration failed:", error);
        process.exit(1);
    } finally {
        if (devClient) await devClient.pool.end();
        if (prodClient) await prodClient.pool.end();
        logger.close();
    }
}

main();
