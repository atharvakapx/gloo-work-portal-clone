import { DB_ENV } from "@gloo-work-portal/env/db";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: DB_ENV.DATABASE_URL,
});

const db = drizzle({ client: pool });

export { db };
