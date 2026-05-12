export function Capitalize(str: string) {
    if (!str) return "";

    return String(str)
        .split(/[_\-/\s]+/) // Split on _, -, /, or whitespace
        .map(
            (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ");
}

export function getInitials(name: string | null | undefined, fallback = "?") {
    if (!name) return fallback;

    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return fallback;

    const first = parts[0]?.charAt(0) ?? "";
    const last =
        parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";

    return (first + last).toUpperCase() || fallback;
}
