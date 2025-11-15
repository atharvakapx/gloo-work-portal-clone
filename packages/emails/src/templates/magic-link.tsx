import {
    Body,
    Container,
    Font,
    Head,
    Hr,
    Html,
    Link,
    Preview,
    Section,
    Text,
} from "@react-email/components";
import React from "react";
import * as s from "../styles";

type MagicLinkEmailProps = {
    url: string;
};

export function MagicLinkEmail({ url }: MagicLinkEmailProps): React.ReactNode {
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

            <Preview>Log in with this magic link.</Preview>
            <Body style={s.main}>
                <Container style={s.container}>
                    <Section style={{ padding: "20px 40px 0px 40px" }}>
                        <Text style={s.text}>
                            Click on this{" "}
                            <Link
                                style={{ ...s.link, fontWeight: 600 }}
                                href={url}
                            >
                                Link
                            </Link>{" "}
                            to access your Gloo Work Portal account
                        </Text>
                        <Text style={s.text}>
                            Have a rockin’ work day ahead. Let’s Gloo!
                        </Text>
                    </Section>
                    <br />
                    <Section style={{ padding: "10px  40px 20px 40px" }}>
                        <Text style={s.text}>
                            In case you’re having trouble clicking the link
                            above, copy and paste this into your browser:
                        </Text>
                        <Text
                            style={{
                                ...s.link,
                                textAlign: "left",
                                wordBreak: "break-all",
                            }}
                        >
                            {url}
                        </Text>
                    </Section>

                    <Hr style={s.hr} />
                    <Section style={{ padding: "0 40px" }}>
                        <Text style={s.footer}>
                            This invitation was intended for you. If you were
                            not expecting this invitation, you can ignore this
                            email.
                        </Text>
                    </Section>
                </Container>
            </Body>
        </Html>
    );
}

MagicLinkEmail.PreviewProps = {
    url: "https://gloo.work/magic-link?token=1234567890",
};

export default MagicLinkEmail;
