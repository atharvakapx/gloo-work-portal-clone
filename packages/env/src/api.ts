import { ArkErrors, type } from "arktype";

const ApiEnvType = type({
    APP_ENV: "'development' | 'production' | 'preview'",
    TZ: "string = 'Etc/UTC'",
    PORT: "string = '8000'",
});

const envWithDefaults = {
    ...process.env,
    PORT: process.env.PORT || "8000",
};

const apiEnv = ApiEnvType(envWithDefaults);

if (apiEnv instanceof ArkErrors) {
    throw new Error(apiEnv.summary);
}

export const API_ENV = {
    ...apiEnv,
    PORT: parseInt(apiEnv.PORT),
};
