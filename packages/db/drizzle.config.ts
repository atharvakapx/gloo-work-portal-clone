import { DB_ENV } from "@gloo-work-portal/env/db";
import type { Config } from "drizzle-kit";

export default {
    schema: "./src/schemas/index.ts",
    out: "./migrations",
    dialect: "postgresql",
    dbCredentials: {
        url: DB_ENV.DATABASE_URL,
    },
    migrations: {
        prefix: "timestamp",
    },
} satisfies Config;
