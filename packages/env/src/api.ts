import "@dotenvx/dotenvx/config";

import { ArkErrors, type } from "arktype";

const ApiEnvType = type({
    API_ENV: "'development' | 'production' | 'preview'",
    TZ: "string = 'Etc/UTC'",
    API_PORT: "string = '8000'",
});

const envWithDefaults = {
    ...process.env,
    API_PORT: process.env.API_PORT || "8000",
};

const apiEnv = ApiEnvType(envWithDefaults);

if (apiEnv instanceof ArkErrors) {
    throw new Error(apiEnv.summary);
}

export const API_ENV = {
    ...apiEnv,
    API_PORT: parseInt(apiEnv.API_PORT),
};
