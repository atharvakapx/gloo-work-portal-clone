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
    Link,
    Preview,
    Row,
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
                    {/* <Section>
                        <Row>
                            <Column align="center">
                                <Img
                                    src={`https://cdn.prod.website-files.com/64352408d3bb944a684bcf3a/647da998d26307fdae983f11_gloo-agency.svg`}
                                    width="100"
                                    alt="Gloo"
                                />
                            </Column>
                        </Row>
                    </Section> */}

                    <Heading style={s.heading}>
                        Your magic link for{" "}
                        <Link href={"https://gloo.work"} style={s.link}>
                            Gloo Work Portal
                        </Link>
                    </Heading>

                    <Section style={{ padding: "20px 40px" }}>
                        <Text style={s.text}>
                            Welcome! Use the button below to sign in and you'll
                            be on your way.
                        </Text>
                        <Text style={s.text}>
                            If you didn't request this, you can safely ignore
                            this email.
                        </Text>
                    </Section>

                    <Row>
                        <Column align="center">
                            <Button style={s.button} href={url}>
                                Sign In
                            </Button>
                        </Column>
                    </Row>

                    <Section style={{ padding: "20px 40px" }}>
                        <Text style={s.text}>
                            If the button above doesn't work, you can also copy
                            and paste this link into your browser:
                        </Text>
                        <Text
                            style={{
                                ...s.link,
                                textAlign: "center",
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
