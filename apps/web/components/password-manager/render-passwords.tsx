"use client";

import type { Password, User } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { RenderPassword } from "./render-password";

export function RenderPasswords({
    data,
    user,
    tab,
}: {
    data: Password[];
    user: User;
    tab: string;
}) {
    // Group passwords by category
    const passwordsByCategory: Record<string, Password[]> = {};

    data.forEach((item) => {
        const normalizedCategory = item.category.trim().toLowerCase();
        if (!passwordsByCategory[normalizedCategory]) {
            passwordsByCategory[normalizedCategory] = [];
        }
        passwordsByCategory[normalizedCategory].push(item);
    });

    const categoryKeys = Object.keys(passwordsByCategory);

    return (
        <div className="flex h-full w-full flex-col gap-8">
            {/* Password cards */}
            {data.length > 0 ? (
                tab == "all" ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                        {data.map((p) => (
                            <RenderPassword
                                key={p.id}
                                data={p}
                                canEdit={
                                    user.type === USER_TYPES.ADMIN ||
                                    user.id === p.createdBy.id
                                }
                            />
                        ))}
                    </div>
                ) : (
                    // Category view
                    <div className="flex flex-col gap-12">
                        {categoryKeys.map((categoryKey) => {
                            const categoryPasswords =
                                passwordsByCategory[categoryKey];
                            if (categoryPasswords.length === 0) return null;

                            return (
                                <div
                                    key={categoryKey}
                                    className="flex flex-col gap-4"
                                >
                                    <h2 className="text-xl font-semibold capitalize">
                                        {Capitalize(categoryKey)}
                                    </h2>
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                                        {categoryPasswords.map((p) => (
                                            <RenderPassword
                                                key={p.id}
                                                data={p}
                                                canEdit={
                                                    user.type ===
                                                        USER_TYPES.ADMIN ||
                                                    p.createdBy.id === user.id
                                                }
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )
            ) : (
                <div className="flex h-full w-full items-center justify-center">
                    <p>No data found!</p>
                </div>
            )}
        </div>
    );
}
