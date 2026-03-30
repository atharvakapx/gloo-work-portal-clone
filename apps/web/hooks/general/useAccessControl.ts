"use client";

import {
    SIDEBAR_FOOTER_ITEMS,
    SIDEBAR_ITEMS,
} from "@/components/dashboard/layout/sidebar-items";
import { APP_ACCESS_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import type {
    AppAccessTypeValue,
    AppValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import { useMemo } from "react";

// Types for flattened routes
export type FlattenedRoute = {
    fullPath: string;
    appKey?: AppValue;
    requiredLevel?: AppAccessTypeValue;
};

// Hook
export function useAccessControl(
    currentUserRole: UserTypeValue,
    appAccessMap: Record<AppValue, AppAccessTypeValue>
) {
    const isAdmin = currentUserRole === USER_TYPES.ADMIN;

    /**
     * ✅ Unified access check for any item or route
     */
    const canAccess = (
        appKey?: AppValue,
        requiredLevel?: AppAccessTypeValue
    ) => {
        // Global ADMIN → allow all
        if (isAdmin) return true;

        // If no appKey → only role check
        if (!appKey) {
            if (requiredLevel === APP_ACCESS_TYPES.ADMIN) return false;
            return true;
        }

        // If user has no access to this app → deny
        const userAccess = appAccessMap[appKey];
        if (!userAccess) return false;

        // USER required → allow any access
        if (!requiredLevel || requiredLevel === APP_ACCESS_TYPES.USER)
            return true;

        // ADMIN required → must have admin access for this app
        return userAccess === APP_ACCESS_TYPES.ADMIN;
    };

    /**
     * ✅ Check if user can access a sidebar **parent item**
     */
    const canAccessItem = (item: {
        appKey?: AppValue;
        requiredLevel?: AppAccessTypeValue;
    }) => {
        return canAccess(item.appKey, item.requiredLevel);
    };

    /**
     * ✅ Filter visible sub-items for a parent
     */
    const getVisibleSubItems = (parent: {
        appKey?: AppValue;
        items?: {
            title: string;
            url: string;
            requiredLevel?: AppAccessTypeValue;
        }[];
    }) => {
        if (!parent.items) return [];
        return parent.items.filter((sub) =>
            canAccess(parent.appKey, sub.requiredLevel)
        );
    };

    /**
     * ✅ Flatten all sidebar routes for route guard
     */
    const flattenedRoutes: FlattenedRoute[] = useMemo(() => {
        const routes: FlattenedRoute[] = [];

        [...SIDEBAR_ITEMS, ...SIDEBAR_FOOTER_ITEMS].forEach((item) => {
            // Push parent
            routes.push({
                fullPath: item.url,
                appKey: item.appKey,
                requiredLevel: item.requiredLevel,
            });

            // Push sub-items
            item.items?.forEach((sub) => {
                routes.push({
                    fullPath: `${item.url}${sub.url}`,
                    appKey: item.appKey,
                    requiredLevel: sub?.requiredLevel
                        ? sub.requiredLevel
                        : item.requiredLevel,
                });
            });
        });

        return routes;
    }, []);

    /**
     * ✅ Check route access
     */
    const canAccessRoute = (route: FlattenedRoute) =>
        canAccess(route.appKey, route.requiredLevel);

    return {
        isAdmin,
        canAccess,
        canAccessItem,
        canAccessRoute,
        getVisibleSubItems,
        getFlattenedRoutes: () => flattenedRoutes,
    };
}
