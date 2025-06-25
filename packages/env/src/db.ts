import { config } from "@dotenvx/dotenvx";
import { ArkErrors, type } from "arktype";

// Load .env from root of monorepo
config();

const DbEnvType = type({
    DATABASE_URL: "string",
});

const dbEnv = DbEnvType(process.env);

if (dbEnv instanceof ArkErrors) {
    throw new Error(dbEnv.summary);
}

export const DB_ENV = dbEnv;
