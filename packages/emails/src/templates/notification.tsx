import {
    Body,
    Button,
    Column,
    Container,
    Font,
    Head,
    Heading,
    Hr,
    Html,
    Preview,
    Row,
    Section,
    Text,
} from "@react-email/components";
import React from "react";
import * as s from "../styles";

type NotificationEmailProps = {
    title: string;
    description?: string;
    link?: string;
    metadata?: Record<string, unknown>;
};

export function NotificationEmail({
    title,
    description,
    link,
}: NotificationEmailProps): React.ReactNode {
    return (
        <Html lang="en">
            <Head>
                <Font
                    fontFamily="Inter"
                    fallbackFontFamily="sans-serif"
                    webFont={{
                        url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
                        format: "woff2",
                    }}
                    fontWeight={400}
                    fontStyle="normal"
                />
            </Head>
            <Preview>{title}</Preview>
            <Body style={s.main}>
                <Container style={s.container}>
                    <Heading style={s.heading}>{title}</Heading>

                    {description && (
                        <Section style={{ padding: "20px 40px" }}>
                            <Text style={s.text}>{description}</Text>
                        </Section>
                    )}

                    {link && (
                        <Row>
                            <Column align="center">
                                <Button style={s.button} href={link}>
                                    View Details
                                </Button>
                            </Column>
                        </Row>
                    )}

                    {link && (
                        <Section style={{ padding: "20px 40px" }}>
                            <Text style={s.text}>
                                If the button above doesn't work, you can also
                                copy and paste this link into your browser:
                            </Text>
                            <Text
                                style={{
                                    ...s.link,
                                    textAlign: "center",
                                    wordBreak: "break-all",
                                }}
                            >
                                {link}
                            </Text>
                        </Section>
                    )}

                    <Hr style={s.hr} />

                    <Section style={{ padding: "0 40px" }}>
                        <Text style={s.footer}>
                            You received this notification from Gloo Work
                            Portal.
                        </Text>
                    </Section>
                </Container>
            </Body>
        </Html>
    );
}

NotificationEmail.PreviewProps = {
    title: "New Expense Submission",
    description:
        "Your expense has been submitted for review and is pending approval.",
    link: "https://gloo.work/expenses/123",
    metadata: { testType: "email" },
} as NotificationEmailProps;

export default NotificationEmail;
