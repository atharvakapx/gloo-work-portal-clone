import { db } from "@gloo-work-portal/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        usePlural: true,
    }),
    advanced: {
        database: {
            generateId: false,
        },
    },
    user: {
        additionalFields: {
            type: {
                fieldName: "type",
                type: "string",
                required: true,
                defaultValue: "user",
            },
            role: {
                fieldName: "role",
                type: "string",
                required: false,
            },
            phone: {
                fieldName: "phone",
                type: "string",
                required: false,
            },
            discordUsername: {
                fieldName: "discord_username",
                type: "string",
                required: false,
            },
            country: {
                fieldName: "country",
                type: "string",
                required: false,
            },
            costPerHour: {
                fieldName: "cost_per_hour",
                type: "number",
                required: true,
            },
        },
    },
});
