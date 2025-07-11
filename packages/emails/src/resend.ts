import { API_ENV } from "@gloo-work-portal/env/api";
import React from "react";
import { Resend } from "resend";

const resend = new Resend(API_ENV.RESEND_API_KEY);

type SendEmailOptions = {
    to: string;
    subject: string;
    react: React.ReactNode;
    from?: string;
};

export async function sendEmail({
    to,
    subject,
    react,
    from = "Gloo Work Portal <noreply@gloo.work>",
}: SendEmailOptions) {
    return await resend.emails.send({
        from,
        to,
        subject,
        react,
    });
}
