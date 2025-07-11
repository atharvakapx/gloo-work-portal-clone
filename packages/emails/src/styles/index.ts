const colors = {
    background: "#ffffff",
    foreground: "#0a0a0a",
    card: "#ffffff",
    cardForeground: "#0a0a0a",
    popover: "#ffffff",
    popoverForeground: "#0a0a0a",
    primary: "#fd2d7d",
    primaryForeground: "#fafafa",
    secondary: "#f7e147",
    secondaryForeground: "#171717",
    muted: "#f5f5f5",
    mutedForeground: "#737373",
    accent: "#f5f5f5",
    accentForeground: "#171717",
    destructive: "#e7000b",
    destructiveForeground: "#ffffff",
    border: "#e5e5e5",
    input: "#e5e5e5",
    ring: "#a1a1a1",
};

const typography = {
    fontSans: "Inter, sans-serif",
    fontSerif: "Roboto, sans-serif",
    fontMono: "Roboto Mono, monospace",
};

const radius = {
    sm: "6px",
    md: "8px",
    lg: "10px",
    xl: "14px",
};

const shadows = {
    "2xs": "0 1px 3px 0px hsl(0 0% 0% / 0.05)",
    xs: "0 1px 3px 0px hsl(0 0% 0% / 0.05)",
    sm: "0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1)",
    DEFAULT:
        "0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1)",
    md: "0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 2px 4px -1px hsl(0 0% 0% / 0.1)",
    lg: "0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 4px 6px -1px hsl(0 0% 0% / 0.1)",
    xl: "0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 8px 10px -1px hsl(0 0% 0% / 0.1)",
    "2xl": "0 1px 3px 0px hsl(0 0% 0% / 0.25)",
};

export const main = {
    backgroundColor: colors.background,
    fontFamily: typography.fontSans,
};

export const container = {
    border: `1px solid ${colors.border}`,
    margin: "0 auto",
    padding: "20px 0px 48px 0px",
    width: "580px",
    maxWidth: "100%",
    borderRadius: radius.lg,
    boxShadow: shadows.md,
};

export const heading = {
    fontSize: "32px",
    lineHeight: "1.3",
    fontWeight: "700",
    color: colors.foreground,
    textAlign: "center" as const,
};

export const text = {
    fontSize: "16px",
    lineHeight: "1.4",
    color: colors.foreground,
    textAlign: "center" as const,
};

export const button = {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    color: colors.primaryForeground,
    fontSize: "18px",
    textDecoration: "none",
    textAlign: "center" as const,
    display: "block",
    width: "fit-content",
    padding: "14px 40px",
};

export const link = {
    color: colors.primary,
    textDecoration: "underline",
};

export const hr = {
    borderColor: colors.border,
    margin: "20px 0",
};

export const footer = {
    color: colors.mutedForeground,
    fontSize: "14px",
    marginBottom: "10px",
    textAlign: "center" as const,
};
