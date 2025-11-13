#!/usr/bin/env tsx

import { db } from "@gloo-work-portal/db";
import {
    departmentTable,
    departmentUserTable,
    leadTable,
    passwordTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    LeadClassificationValue,
    LeadStatusValue,
    LeadTypeValue,
} from "@gloo-work-portal/types/db";
import { encrypt } from "@gloo-work-portal/utils/password";
import { checkbox, confirm } from "@inquirer/prompts";
import { and, eq } from "drizzle-orm";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import XLSX from "xlsx";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const excelFilePath = path.join(
    __dirname,
    "data",
    "gloo_work_portal_data_import_24oct.xlsx"
);
const logsDir = path.join(__dirname, "logs");

// Ensure logs directory exists
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Create logger that writes to both console and file
class Logger {
    private logFile: string;
    private logStream: fs.WriteStream;

    constructor() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        this.logFile = path.join(logsDir, `import-data-${timestamp}.log`);
        this.logStream = fs.createWriteStream(this.logFile, { flags: "a" });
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

const logger = new Logger();

interface UserRow {
    name: string;
    email: string;
    type: "admin" | "user";
    description?: string;
    role?: string;
    title?: string;
    phone?: string;
    discord_username?: string;
    country?: string;
    base_cost_per_hour?: number;
    start_date?: string | number;
    end_probation_date?: string | number;
    no_of_months?: number;
    agency_cost_per_hour?: number;
    department?: string;
}

interface DepartmentRow {
    name: string;
    description?: string;
    base_cost_per_hour?: number;
    agency_cost_per_hour?: number;
}

interface PasswordRow {
    name: string;
    url: string;
    username: string;
    password: string;
    two_factor?: string;
    two_factor_details?: string;
    category: string;
    additional_note?: string;
}

interface LeadRow {
    project_name?: string;
    owner_name?: string;
    company_name: string;
    company_url?: string;
    contact_name: string;
    contact_email?: string;
    priority: string;
    type: string;
    confidence?: number;
    estimated_value?: number;
    estimated_cost?: number;
    estimated_cost_file_id?: string;
    estimated_close_date?: string | number;
    status?: string;
}

function parseDate(dateStr: string | number | undefined): string | undefined {
    if (!dateStr) return undefined;

    // Handle Excel date serial numbers
    if (typeof dateStr === "number") {
        const date = new Date((dateStr - 25569) * 86400 * 1000);
        return date.toISOString().split("T")[0];
    }

    // Handle string dates in DD-MM-YYYY format
    if (typeof dateStr === "string") {
        const parts = dateStr.split("-");
        if (parts.length === 3) {
            return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
        }
    }

    return undefined;
}

function formatPhoneWithCountryCode(
    phone: string | undefined,
    country: string | undefined
): string | undefined {
    if (!phone || !country) return phone;

    // Skip if phone already has country code (starts with +)
    if (phone.startsWith("+")) return phone;

    // Country code mapping
    const countryCodes: Record<string, string> = {
        singapore: "+65",
        philippines: "+63",
        india: "+91",
        "united states": "+1",
        usa: "+1",
        "united kingdom": "+44",
        uk: "+44",
        australia: "+61",
        canada: "+1",
        malaysia: "+60",
        indonesia: "+62",
        thailand: "+66",
        vietnam: "+84",
        japan: "+81",
        "south korea": "+82",
        china: "+86",
        "hong kong": "+852",
        taiwan: "+886",
        germany: "+49",
        france: "+33",
        netherlands: "+31",
        belgium: "+32",
        italy: "+39",
        spain: "+34",
        brazil: "+55",
        mexico: "+52",
        argentina: "+54",
        chile: "+56",
        colombia: "+57",
        peru: "+51",
        "south africa": "+27",
        egypt: "+20",
        uae: "+971",
        "saudi arabia": "+966",
        turkey: "+90",
        russia: "+7",
        ukraine: "+380",
        poland: "+48",
        "czech republic": "+420",
        hungary: "+36",
        romania: "+40",
        greece: "+30",
        portugal: "+351",
        sweden: "+46",
        norway: "+47",
        denmark: "+45",
        finland: "+358",
        iceland: "+354",
        ireland: "+353",
        switzerland: "+41",
        austria: "+43",
        "new zealand": "+64",
        pakistan: "+92",
        bangladesh: "+880",
        "sri lanka": "+94",
        nepal: "+977",
        myanmar: "+95",
        cambodia: "+855",
        laos: "+856",
        brunei: "+673",
    };

    const countryKey = country.toLowerCase().trim();
    const countryCode = countryCodes[countryKey];

    if (countryCode) {
        // Remove any leading zeros or other formatting
        const cleanPhone = phone.replace(/^0+/, "");
        return `${countryCode} ${cleanPhone}`;
    }

    // If country not found, return original phone
    return phone;
}

function parseSheetData<T>(worksheet: XLSX.WorkSheet): T[] {
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
    }) as unknown[][];

    if (jsonData.length < 2) return [];

    const headers = jsonData[0] as string[];
    const rows = jsonData.slice(1);

    return rows
        .map((row) => {
            const obj: Record<string, unknown> = {};
            headers.forEach((header, index) => {
                if (row[index] !== undefined && row[index] !== "") {
                    obj[header] = row[index];
                }
            });
            return obj;
        })
        .filter((obj) => Object.keys(obj).length > 0) as T[];
}

async function importDepartments(
    departmentData: DepartmentRow[],
    adminUserId: string
) {
    logger.log(`\n[DEPT] Importing ${departmentData.length} departments...`);

    const results: Array<typeof departmentTable.$inferSelect> = [];

    for (const dept of departmentData) {
        if (!dept.name) continue;

        try {
            const existingDept = await db
                .select()
                .from(departmentTable)
                .where(eq(departmentTable.name, dept.name))
                .limit(1);

            if (existingDept.length > 0) {
                // Update existing department with new data
                const [updatedDept] = await db
                    .update(departmentTable)
                    .set({
                        description: dept.description,
                        baseRatePerHour: dept.base_cost_per_hour,
                        agencyRatePerHour: dept.agency_cost_per_hour,
                        updatedAt: new Date(),
                    })
                    .where(eq(departmentTable.id, existingDept[0].id))
                    .returning();

                logger.log(
                    `   [UPDATE] Updated department: ${updatedDept.name}`
                );
                results.push(updatedDept);
                continue;
            }

            const [newDept] = await db
                .insert(departmentTable)
                .values({
                    name: dept.name,
                    description: dept.description,
                    baseRatePerHour: dept.base_cost_per_hour,
                    agencyRatePerHour: dept.agency_cost_per_hour,
                    createdBy: adminUserId,
                })
                .returning();

            logger.log(`   [OK] Created department: ${newDept.name}`);
            results.push(newDept);
        } catch (error) {
            logger.error(
                `   [ERROR] Failed to create department "${dept.name}":`,
                error
            );
        }
    }

    return results;
}

async function importUsers(
    userData: UserRow[],
    departments: Array<typeof departmentTable.$inferSelect>,
    adminUserId: string
) {
    logger.log(`\n[USER] Importing ${userData.length} users...`);

    const results: Array<typeof users.$inferSelect> = [];

    for (const user of userData) {
        if (!user.name || !user.email) continue;

        try {
            const existingUser = await db
                .select()
                .from(users)
                .where(eq(users.email, user.email))
                .limit(1);

            const formattedPhone = formatPhoneWithCountryCode(
                user.phone,
                user.country
            );

            if (existingUser.length > 0) {
                // Update existing user with new data
                const [updatedUser] = await db
                    .update(users)
                    .set({
                        name: user.name,
                        type: user.type || "user",
                        description: user.description,
                        role: user.role,
                        title: user.title,
                        phone: formattedPhone,
                        discordUsername: user.discord_username,
                        country: user.country,
                        baseCostPerHour: user.base_cost_per_hour,
                        agencyCostPerHour: user.agency_cost_per_hour,
                        startProbationDate: parseDate(user.start_date),
                        endProbationDate: parseDate(user.end_probation_date),
                        noOfMonths: user.no_of_months,
                        updatedAt: new Date(),
                    })
                    .where(eq(users.id, existingUser[0].id))
                    .returning();

                logger.log(
                    `   [UPDATE] Updated user: ${updatedUser.name} (${updatedUser.email})`
                );
                if (formattedPhone && user.phone !== formattedPhone) {
                    logger.log(
                        `      [PHONE] Formatted: ${user.phone} -> ${formattedPhone}`
                    );
                }

                // Update department assignment if specified
                if (user.department) {
                    const department = departments.find(
                        (d) => d.name === user.department
                    );
                    if (department) {
                        try {
                            // First, remove existing department assignment
                            await db
                                .delete(departmentUserTable)
                                .where(
                                    eq(
                                        departmentUserTable.userId,
                                        updatedUser.id
                                    )
                                );

                            // Then add new department assignment
                            await db.insert(departmentUserTable).values({
                                departmentId: department.id,
                                userId: updatedUser.id,
                            });
                            logger.log(
                                `      [DEPT] Updated department assignment: ${user.department}`
                            );
                        } catch (error) {
                            logger.error(
                                `      [ERROR] Failed to update department assignment:`,
                                error
                            );
                        }
                    }
                }

                results.push(updatedUser);
                continue;
            }

            const [newUser] = await db
                .insert(users)
                .values({
                    name: user.name,
                    email: user.email,
                    type: user.type || "user",
                    description: user.description,
                    role: user.role,
                    title: user.title,
                    phone: formattedPhone,
                    discordUsername: user.discord_username,
                    country: user.country,
                    baseCostPerHour: user.base_cost_per_hour,
                    agencyCostPerHour: user.agency_cost_per_hour,
                    startProbationDate: parseDate(user.start_date),
                    endProbationDate: parseDate(user.end_probation_date),
                    noOfMonths: user.no_of_months,
                })
                .returning();

            logger.log(
                `   [OK] Created user: ${newUser.name} (${newUser.email})`
            );
            if (formattedPhone && user.phone !== formattedPhone) {
                logger.log(
                    `      [PHONE] Formatted: ${user.phone} -> ${formattedPhone}`
                );
            }

            // Assign user to department if specified
            if (user.department) {
                const department = departments.find(
                    (d) => d.name === user.department
                );
                if (department) {
                    try {
                        await db.insert(departmentUserTable).values({
                            departmentId: department.id,
                            userId: newUser.id,
                        });
                        logger.log(
                            `      [DEPT] Assigned to department: ${user.department}`
                        );
                    } catch (error) {
                        logger.error(
                            `      [ERROR] Failed to assign to department:`,
                            error
                        );
                    }
                }
            }

            results.push(newUser);
        } catch (error) {
            logger.error(
                `   [ERROR] Failed to create user "${user.email}":`,
                error
            );
        }
    }

    return results;
}

async function importPasswords(
    passwordData: PasswordRow[],
    adminUserId: string
) {
    logger.log(`\n[PASS] Importing ${passwordData.length} passwords...`);

    const results: Array<typeof passwordTable.$inferSelect> = [];

    for (const pwd of passwordData) {
        if (
            !pwd.name ||
            !pwd.url ||
            !pwd.username ||
            !pwd.password ||
            !pwd.category
        )
            continue;

        try {
            const encryptedPassword = await encrypt(pwd.password);

            const existingPassword = await db
                .select()
                .from(passwordTable)
                .where(eq(passwordTable.name, pwd.name))
                .limit(1);

            if (existingPassword.length > 0) {
                // Update existing password with new data
                const [updatedPassword] = await db
                    .update(passwordTable)
                    .set({
                        url: pwd.url,
                        username: pwd.username,
                        password: encryptedPassword,
                        twoFactor: pwd.two_factor,
                        twoFactorDetails: pwd.two_factor_details,
                        category: pwd.category
                            .toLowerCase()
                            .replace(
                                /\s+/g,
                                "_"
                            ) as typeof passwordTable.$inferInsert.category,
                        additionalNote: pwd.additional_note,
                        updatedAt: new Date(),
                    })
                    .where(eq(passwordTable.id, existingPassword[0].id))
                    .returning();

                logger.log(
                    `   [UPDATE] Updated password: ${updatedPassword.name}`
                );
                results.push(updatedPassword);
                continue;
            }

            const [newPassword] = await db
                .insert(passwordTable)
                .values({
                    name: pwd.name,
                    url: pwd.url,
                    username: pwd.username,
                    password: encryptedPassword,
                    twoFactor: pwd.two_factor,
                    twoFactorDetails: pwd.two_factor_details,
                    category: pwd.category
                        .toLowerCase()
                        .replace(
                            /\s+/g,
                            "_"
                        ) as typeof passwordTable.$inferInsert.category,
                    createdBy: adminUserId,
                })
                .returning();

            logger.log(`   [OK] Created password: ${newPassword.name}`);
            results.push(newPassword);
        } catch (error) {
            logger.error(
                `   [ERROR] Failed to create password "${pwd.name}":`,
                error
            );
        }
    }

    return results;
}

async function importLeads(
    leadData: LeadRow[],
    adminUserId: string,
    allUsers: Array<typeof users.$inferSelect>
) {
    logger.log(
        `\n[LEAD] Importing ${leadData.length} leads/sales manager data...`
    );

    const results: Array<typeof leadTable.$inferSelect> = [];

    for (const lead of leadData) {
        if (
            !lead.company_name ||
            !lead.contact_name ||
            !lead.project_name ||
            !lead.priority ||
            !lead.type
        ) {
            logger.log(
                `   [SKIP] Missing required fields for lead: ${lead.company_name || lead.project_name || "unknown"}`
            );
            continue;
        }

        try {
            // Find owner by name if specified
            let ownerId: string | undefined;
            if (lead.owner_name) {
                const owner = allUsers.find((u) => {
                    if (!lead.owner_name) return false;
                    return u.name
                        .toLowerCase()
                        .startsWith(lead.owner_name.toLowerCase());
                });
                if (owner) {
                    ownerId = owner.id;
                } else {
                    logger.log(
                        `   [WARN] Owner not found by name: ${lead.owner_name}`
                    );
                }
            }

            // Check if lead exists (by company name and project name)
            const existingLead = await db
                .select()
                .from(leadTable)
                .where(
                    and(
                        eq(leadTable.companyName, lead.company_name),
                        eq(leadTable.projectName, lead.project_name)
                    )
                )
                .limit(1);

            if (
                existingLead.length > 0 &&
                existingLead[0].projectName === lead.project_name
            ) {
                // Update existing lead
                const [updatedLead] = await db
                    .update(leadTable)
                    .set({
                        projectName: lead.project_name,
                        companyUrl: lead.company_url,
                        contactEmail: lead.contact_email,
                        ownerId: ownerId,
                        classification:
                            lead.priority.toLowerCase() as LeadClassificationValue,
                        type: lead.type.toLowerCase() as LeadTypeValue,
                        confidence: (lead.confidence || 50) as
                            | 25
                            | 50
                            | 75
                            | 100,
                        estimatedValue: lead.estimated_value?.toString(),
                        estimatedCost: lead.estimated_cost?.toString(),
                        estimatedCloseDate: parseDate(
                            lead.estimated_close_date
                        ),
                        status: (lead.status?.toLowerCase() ||
                            "new") as LeadStatusValue,
                        updatedAt: new Date(),
                    })
                    .where(eq(leadTable.id, existingLead[0].id))
                    .returning();

                logger.log(
                    `   [UPDATE] Updated lead: ${updatedLead.companyName} - ${updatedLead.projectName}`
                );
                results.push(updatedLead);
                continue;
            }

            const [newLead] = await db
                .insert(leadTable)
                .values({
                    projectName: lead.project_name,
                    companyName: lead.company_name,
                    companyUrl: lead.company_url,
                    contactName: lead.contact_name,
                    contactEmail: lead.contact_email,
                    createdBy: adminUserId,
                    ownerId: ownerId,
                    classification:
                        lead.priority.toLowerCase() as LeadClassificationValue,
                    type: lead.type.toLowerCase() as LeadTypeValue,
                    confidence: (lead.confidence || 50) as 25 | 50 | 75 | 100,
                    estimatedValue: lead.estimated_value?.toString(),
                    estimatedCost: lead.estimated_cost?.toString(),
                    estimatedCloseDate:
                        parseDate(lead.estimated_close_date) ||
                        new Date().toISOString().split("T")[0],
                    status: (lead.status?.toLowerCase() ||
                        "new") as LeadStatusValue,
                })
                .returning();

            logger.log(
                `   [OK] Created lead: ${newLead.companyName} - ${newLead.projectName}`
            );
            results.push(newLead);
        } catch (error) {
            logger.error(
                `   [ERROR] Failed to create/update lead "${lead.company_name}":`,
                error
            );
        }
    }

    return results;
}

async function getImportOptions(): Promise<{
    importDepartments: boolean;
    importUsers: boolean;
    importPasswords: boolean;
    importLeads: boolean;
}> {
    // Check for --all flag to skip prompts
    const args = process.argv.slice(2);
    if (args.includes("--all") || args.includes("-a")) {
        logger.log("[AUTO] Importing all sheets (--all flag detected)");
        return {
            importDepartments: true,
            importUsers: true,
            importPasswords: true,
            importLeads: true,
        };
    }

    console.log("\n📋 Select which data to import:");
    console.log(
        "   For security reasons, you can choose what to import locally\n"
    );

    const selectedSheets = await checkbox({
        message: "What would you like to import?",
        choices: [
            {
                name: "Departments",
                value: "departments",
                checked: true,
            },
            {
                name: "Users (including admin user)",
                value: "users",
                checked: true,
            },
            {
                name: "Passwords (⚠️  contains sensitive data)",
                value: "passwords",
                checked: false,
            },
            {
                name: "Sales Manager / Leads",
                value: "leads",
                checked: true,
            },
        ],
    });

    const importOptions = {
        importDepartments: selectedSheets.includes("departments"),
        importUsers: selectedSheets.includes("users"),
        importPasswords: selectedSheets.includes("passwords"),
        importLeads: selectedSheets.includes("leads"),
    };

    // Show selected plan
    console.log("\n📊 Import Plan:");
    console.log(
        `   Departments: ${importOptions.importDepartments ? "✅ YES" : "❌ NO"}`
    );
    console.log(`   Users: ${importOptions.importUsers ? "✅ YES" : "❌ NO"}`);
    console.log(
        `   Passwords: ${importOptions.importPasswords ? "✅ YES" : "❌ NO"}`
    );
    console.log(
        `   Sales/Leads: ${importOptions.importLeads ? "✅ YES" : "❌ NO"}`
    );

    const shouldProceed = await confirm({
        message: "Proceed with this import plan?",
        default: true,
    });

    if (!shouldProceed) {
        console.log("❌ Import cancelled by user");
        process.exit(0);
    }

    return importOptions;
}

async function runImport() {
    const startTime = Date.now();

    logger.log("[START] Data Import from Excel File");
    logger.log("=" + "=".repeat(50));

    try {
        // Get user preferences for what to import
        const importOptions = await getImportOptions();

        // Read Excel file
        logger.log("[READ] Reading Excel file...");
        const workbook = XLSX.readFile(excelFilePath);
        logger.log(`   Found sheets: ${workbook.SheetNames.join(", ")}`);

        // Parse only required sheets
        let userData: UserRow[] = [];
        let departmentData: DepartmentRow[] = [];
        let passwordData: PasswordRow[] = [];
        let leadData: LeadRow[] = [];

        if (importOptions.importUsers || importOptions.importDepartments) {
            const usersSheet = workbook.Sheets["users"];
            if (!usersSheet) {
                throw new Error("Missing required sheet: users");
            }
            userData = parseSheetData<UserRow>(usersSheet);
            logger.log(
                `   Users to import: ${importOptions.importUsers ? userData.length : 0} (${importOptions.importUsers ? "enabled" : "skipped"})`
            );
        }

        if (importOptions.importDepartments) {
            const departmentsSheet = workbook.Sheets["departments"];
            if (!departmentsSheet) {
                throw new Error("Missing required sheet: departments");
            }
            departmentData = parseSheetData<DepartmentRow>(departmentsSheet);
            logger.log(`   Departments to import: ${departmentData.length}`);
        }

        if (importOptions.importPasswords) {
            const passwordsSheet = workbook.Sheets["passwords"];
            if (!passwordsSheet) {
                throw new Error("Missing required sheet: passwords");
            }
            passwordData = parseSheetData<PasswordRow>(passwordsSheet);
            logger.log(`   Passwords to import: ${passwordData.length}`);
        } else {
            logger.log(`   Passwords to import: 0 (skipped for security)`);
        }

        if (importOptions.importLeads) {
            const leadsSheet = workbook.Sheets["sales_manager"];
            if (!leadsSheet) {
                throw new Error("Missing required sheet: sales_manager");
            }
            leadData = parseSheetData<LeadRow>(leadsSheet);
            logger.log(`   Leads to import: ${leadData.length}`);
        } else {
            logger.log(`   Leads to import: 0 (skipped)`);
        }

        // Find admin user for foreign key references (needed for department/password creation)
        let adminUserId: string | undefined;
        let adminUser: any;

        if (
            importOptions.importUsers ||
            importOptions.importDepartments ||
            importOptions.importPasswords ||
            importOptions.importLeads
        ) {
            adminUser = userData.find((u) => u.type === "admin");

            if (
                !adminUser &&
                (importOptions.importDepartments ||
                    importOptions.importPasswords ||
                    importOptions.importLeads)
            ) {
                // Try to find existing admin in database
                const existingAdmin = await db
                    .select()
                    .from(users)
                    .where(eq(users.type, "admin"))
                    .limit(1);

                if (existingAdmin.length > 0) {
                    adminUserId = existingAdmin[0].id;
                    logger.log(
                        `   Using existing admin user from database: ${existingAdmin[0].email}`
                    );
                } else {
                    throw new Error(
                        "No admin user found in data or database. Admin user required for creating departments/passwords/leads"
                    );
                }
            } else if (adminUser && importOptions.importUsers) {
                // Process admin user when importing users
                const existingAdmin = await db
                    .select()
                    .from(users)
                    .where(eq(users.email, adminUser.email))
                    .limit(1);

                if (existingAdmin.length > 0) {
                    adminUserId = existingAdmin[0].id;

                    // Update existing admin user with new data
                    const formattedAdminPhone = formatPhoneWithCountryCode(
                        adminUser.phone,
                        adminUser.country
                    );
                    const [updatedAdmin] = await db
                        .update(users)
                        .set({
                            name: adminUser.name,
                            type: "admin",
                            description: adminUser.description,
                            role: adminUser.role,
                            title: adminUser.title,
                            phone: formattedAdminPhone,
                            discordUsername: adminUser.discord_username,
                            country: adminUser.country,
                            baseCostPerHour: adminUser.base_cost_per_hour,
                            agencyCostPerHour: adminUser.agency_cost_per_hour,
                            startProbationDate: parseDate(adminUser.start_date),
                            endProbationDate: parseDate(
                                adminUser.end_probation_date
                            ),
                            noOfMonths: adminUser.no_of_months,
                            updatedAt: new Date(),
                        })
                        .where(eq(users.id, existingAdmin[0].id))
                        .returning();

                    logger.log(
                        `   [UPDATE] Updated admin user: ${updatedAdmin.email}`
                    );
                    if (
                        formattedAdminPhone &&
                        adminUser.phone !== formattedAdminPhone
                    ) {
                        logger.log(
                            `      [PHONE] Formatted: ${adminUser.phone} -> ${formattedAdminPhone}`
                        );
                    }
                } else {
                    // Create admin first
                    const formattedPhone = formatPhoneWithCountryCode(
                        adminUser.phone,
                        adminUser.country
                    );
                    const [newAdmin] = await db
                        .insert(users)
                        .values({
                            name: adminUser.name,
                            email: adminUser.email,
                            type: "admin",
                            description: adminUser.description,
                            role: adminUser.role,
                            title: adminUser.title,
                            phone: formattedPhone,
                            discordUsername: adminUser.discord_username,
                            country: adminUser.country,
                            baseCostPerHour: adminUser.base_cost_per_hour,
                            agencyCostPerHour: adminUser.agency_cost_per_hour,
                            startProbationDate: parseDate(adminUser.start_date),
                            endProbationDate: parseDate(
                                adminUser.end_probation_date
                            ),
                            noOfMonths: adminUser.no_of_months,
                        })
                        .returning();

                    adminUserId = newAdmin.id;
                    logger.log(`   Created admin user: ${newAdmin.email}`);
                    if (formattedPhone && adminUser.phone !== formattedPhone) {
                        logger.log(
                            `      [PHONE] Formatted: ${adminUser.phone} -> ${formattedPhone}`
                        );
                    }
                }
            } else if (adminUser) {
                // Not importing users but have admin data - use existing or fail
                const existingAdmin = await db
                    .select()
                    .from(users)
                    .where(eq(users.email, adminUser.email))
                    .limit(1);

                if (existingAdmin.length > 0) {
                    adminUserId = existingAdmin[0].id;
                    logger.log(
                        `   Using existing admin user: ${adminUser.email}`
                    );
                } else {
                    throw new Error(
                        `Admin user ${adminUser.email} not found in database. Import users first or create admin manually.`
                    );
                }
            }
        } else {
            logger.log(`   No import options selected - nothing to process`);
            return;
        }

        // Import in order: departments first, then users, then passwords, then leads
        let importedDepartments: any[] = [];
        let importedUsers: any[] = [];
        let importedPasswords: any[] = [];
        let importedLeads: any[] = [];
        let allUsers: any[] = [];

        if (importOptions.importDepartments) {
            if (!adminUserId) {
                throw new Error(
                    "Admin user ID required for department import but not found"
                );
            }
            importedDepartments = await importDepartments(
                departmentData,
                adminUserId
            );
        } else {
            // Still need to fetch existing departments for user assignment
            importedDepartments = await db.select().from(departmentTable);
            logger.log(
                `\n[DEPT] Skipped department import (${importedDepartments.length} existing departments available)`
            );
        }

        if (importOptions.importUsers) {
            if (!adminUserId) {
                throw new Error(
                    "Admin user ID required for user import but not found"
                );
            }
            importedUsers = await importUsers(
                userData.filter((u) => u.email !== adminUser.email),
                importedDepartments,
                adminUserId
            );
            // Get all users for lead owner assignment
            allUsers = await db.select().from(users);
        } else {
            logger.log(`\n[USER] Skipped user import (admin user processed)`);
            // Still need to fetch all users for lead owner assignment
            allUsers = await db.select().from(users);
        }

        if (importOptions.importPasswords) {
            if (!adminUserId) {
                throw new Error(
                    "Admin user ID required for password import but not found"
                );
            }
            importedPasswords = await importPasswords(
                passwordData,
                adminUserId
            );
        } else {
            logger.log(`\n[PASS] Skipped password import for security`);
        }

        if (importOptions.importLeads) {
            if (!adminUserId) {
                throw new Error(
                    "Admin user ID required for lead import but not found"
                );
            }
            importedLeads = await importLeads(leadData, adminUserId, allUsers);
        } else {
            logger.log(`\n[LEAD] Skipped lead import`);
        }

        const endTime = Date.now();
        const duration = (endTime - startTime) / 1000;

        logger.log("\n" + "=".repeat(50));
        logger.log("[COMPLETE] IMPORT COMPLETE!");
        logger.log(
            `   Departments processed: ${importOptions.importDepartments ? importedDepartments.length : 0} (${importOptions.importDepartments ? "imported" : "skipped"})`
        );
        logger.log(
            `   Users processed: ${importOptions.importUsers ? importedUsers.length + 1 : 0} ${importOptions.importUsers ? "(including admin)" : "(skipped)"}`
        );
        logger.log(
            `   Passwords processed: ${importOptions.importPasswords ? importedPasswords.length : 0} (${importOptions.importPasswords ? "imported" : "skipped for security"})`
        );
        logger.log(
            `   Leads processed: ${importOptions.importLeads ? importedLeads.length : 0} (${importOptions.importLeads ? "imported" : "skipped"})`
        );
        logger.log(`   Duration: ${duration.toFixed(2)}s`);
        logger.log(`   Note: Records are created or updated as needed`);
        logger.log(
            `   Tip: Use --all flag to skip prompts and import everything`
        );

        logger.close();
        process.exit(0);
    } catch (error) {
        logger.error("[FAILED] Import failed:", error);
        logger.close();
        process.exit(1);
    }
}

// Run the import
runImport().catch((error) => {
    logger.error("[FAILED] Unexpected error:", error);
    logger.close();
    process.exit(1);
});
