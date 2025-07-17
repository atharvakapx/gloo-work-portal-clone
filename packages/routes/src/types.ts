import type { AuthVariables } from "@gloo-work-portal/auth";
import type { AppAccessTypeValue } from "@gloo-work-portal/types/db";

export type HonoVariables = AuthVariables & {
    userAppAccess?: AppAccessTypeValue;
};
