"use client";

import { useAccessControl } from "@/hooks/general/useAccessControl";
import type {
    AppAccessTypeValue,
    AppValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function RouteGuard({
    currentUserRole,
    appAccessMap,
}: {
    currentUserRole: UserTypeValue;
    appAccessMap: Record<AppValue, AppAccessTypeValue>;
}) {
    const pathname = usePathname();
    const router = useRouter();

    const { getFlattenedRoutes, canAccessRoute } = useAccessControl(
        currentUserRole,
        appAccessMap
    );

    useEffect(() => {
        const allRoutes = getFlattenedRoutes();

        const matches = allRoutes.filter((r) =>
            pathname.startsWith(r.fullPath)
        );
        const matched = matches.sort(
            (a, b) => b.fullPath.length - a.fullPath.length
        )[0];
        if (!matched) return; // no match → allow

        if (!canAccessRoute(matched)) {
            router.replace("/dashboard/not-accessible");
        }
    }, [pathname, currentUserRole, appAccessMap, router, getFlattenedRoutes]); // eslint-disable-line

    return null;
}
