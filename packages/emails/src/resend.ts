import { API_ENV } from "@gloo-work-portal/env/api";
import { render, toPlainText } from "@react-email/render";
import React from "react";
import { Resend } from "resend";

const resend = new Resend(API_ENV.RESEND_API_KEY);

type SendEmailOptions = {
    to: string;
    subject: string;
    react?: React.ReactNode;
    html?: string;
    from?: string;
};

export async function sendEmail({
    to,
    subject,
    react,
    html,
    from = "Gloo Work Portal <noreply@gloo.work>",
}: SendEmailOptions) {
    const emailData: {
        from: string;
        to: string;
        subject: string;
        react?: React.ReactNode;
        html?: string;
        text: string;
    } = {
        from,
        to,
        subject,
        text: "",
    };

    if (react) {
        const html = await render(react);
        emailData.html = html;
        emailData.text = toPlainText(html);
    } else if (html) {
        emailData.html = html;
        emailData.text = toPlainText(html);
    } else {
        throw new Error("Either 'react' or 'html' must be provided");
    }

    return await resend.emails.send(emailData);
}
