import * as Sentry from "@sentry/node";
import { API_ENV } from "@gloo-work-portal/env/api";

if (API_ENV.SENTRY_DSN) {
    Sentry.init({
        dsn: API_ENV.SENTRY_DSN,
        environment: API_ENV.API_ENV,
        sendDefaultPii: true,
        tracesSampleRate: API_ENV.API_ENV === "production" ? 0.5 : 1.0,
    });
}

export { Sentry };
