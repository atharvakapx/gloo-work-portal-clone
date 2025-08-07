import type { User } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";

/**
 * Converts an array of app accesses into a lookup map:
 * {
 *   house_rules: "user",
 *   submit_expense_form: "admin",
 *   ...
 * }
 */
export function mapAppAccesses(
    appAccesses?: { app: AppValue; accessType: AppAccessTypeValue }[]
): Record<AppValue, AppAccessTypeValue> {
    if (!appAccesses) return {} as Record<AppValue, AppAccessTypeValue>;

    return appAccesses.reduce(
        (acc, entry) => {
            acc[entry.app] = entry.accessType;
            return acc;
        },
        {} as Record<AppValue, AppAccessTypeValue>
    );
}

export function hasAppAccess({
    user,
    app,
    requiredAccessType,
}: {
    user?: User;
    app: AppValue;
    requiredAccessType?: AppAccessTypeValue;
}) {
    if (!user || !user.appAccesses) return false;

    if (user.type === USER_TYPES.ADMIN) return true;

    const access = user.appAccesses.find((a) => a.app === app);

    if (!access) return false;

    if (!requiredAccessType) return true;

    return access.accessType === requiredAccessType;
}
