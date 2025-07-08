import "@dotenvx/dotenvx/config";
import type { Config } from "drizzle-kit";

export default {
    schema: "./src/schemas/index.ts",
    out: "./migrations",
    dialect: "postgresql",
    dbCredentials: {
        url: process.env.DATABASE_URL!,
    },
    migrations: {
        prefix: "timestamp",
    },
} satisfies Config;
