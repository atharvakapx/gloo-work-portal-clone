import { db } from "@gloo-work-portal/db";
import * as schema from "@gloo-work-portal/db/schemas";
import { sendEmail } from "@gloo-work-portal/emails/resend";
import { MagicLinkEmail } from "@gloo-work-portal/emails/templates";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";

const TRUSTED_ORIGINS =
    process.env.NODE_ENV === "production"
        ? ["https://gloo.work", "https://dev.gloo.work"]
        : [
              "http://localhost:3000",
              "https://gloo.work",
              "https://dev.gloo.work",
          ];

export const auth = betterAuth({
    basePath: "/v1/auth",
    trustedOrigins: TRUSTED_ORIGINS,
    database: drizzleAdapter(db, {
        schema,
        provider: "pg",
        usePlural: true,
    }),
    plugins: [
        magicLink({
            sendMagicLink: async ({ email, url }) => {
                await sendEmail({
                    to: email,
                    subject: "Hey There! Logging in to your Gloo Work Portal?",
                    react: MagicLinkEmail({ url }),
                    from: "Gloo Work Portal <auth@gloo.work>",
                });
            },
            disableSignUp: true,
        }),
    ],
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
            baseCostPerHour: {
                fieldName: "base_cost_per_hour",
                type: "number",
                required: false,
            },
            agencyCostPerHour: {
                fieldName: "agency_cost_per_hour",
                type: "number",
                required: false,
            },
        },
    },
});

export type Auth = typeof auth;
export type AuthUser = typeof auth.$Infer.Session.user;
export type AuthSession = typeof auth.$Infer.Session.session;

export type AuthVariables = {
    user: AuthUser;
    session: AuthSession;
};
