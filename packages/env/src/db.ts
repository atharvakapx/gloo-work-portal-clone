import "@dotenvx/dotenvx/config";

import { ArkErrors, type } from "arktype";

const DbEnvType = type({
    DATABASE_URL: "string",
});

const dbEnv = DbEnvType(process.env);

if (dbEnv instanceof ArkErrors) {
    throw new Error(dbEnv.summary);
}

export const DB_ENV = dbEnv;
