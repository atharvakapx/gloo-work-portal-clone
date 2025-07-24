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
