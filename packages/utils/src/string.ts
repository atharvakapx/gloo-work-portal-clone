export function Capitalize(str: string) {
    if (!str) return "";

    return String(str)
        .split(/[_\-/\s]+/) // Split on _, -, /, or whitespace
        .map(
            (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ");
}
