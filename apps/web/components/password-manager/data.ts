import type { CreatePasswordSchema } from "@gloo-work-portal/validators/password";

export const Passwords: CreatePasswordSchema[] = [
    {
        name: "GitHub Deployment Key",
        category: "production",
        url: "https://github.com",
        username: "deploy_bot",
        password: "F9#kWz1m@2qX",
        authenticationMethod: "none",
        twoFactorDetails: "",
    },
    {
        name: "Google Ads Account",
        category: "growth",
        url: "https://ads.google.com",
        username: "marketing@company.com",
        password: "T$3vKc#91LpX",
        authenticationMethod: "google",
        twoFactorDetails: "Use Google authentication",
    },
    {
        name: "Internal HR Portal",
        category: "clients",
        url: "https://hr.internal.com",
        username: "hr_admin",
        password: "aZ!9r3^Fpq1t",
        authenticationMethod: "sms",
        twoFactorDetails: "Use SMS verification",
    },
    {
        name: "Client Slack Workspace",
        category: "social",
        url: "https://clientworkspace.slack.com",
        username: "project_manager",
        password: "Qp#7L9r%1aBc",
        authenticationMethod: "none",
        twoFactorDetails: "",
    },
    {
        name: "Mailchimp Growth Campaign",
        category: "growth",
        url: "https://mailchimp.com",
        username: "growth.team@company.com",
        password: "Xp9!Lc2^eFzT",
        authenticationMethod: "sms",
        twoFactorDetails: "Use phone for 2FA",
    },
];
