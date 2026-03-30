export function getTabClassName(isActive: boolean): string {
    const base = "rounded-md px-2.5 py-1 text-xs font-medium transition-colors";
    if (isActive) {
        return `${base} bg-background text-foreground shadow-sm`;
    }
    return `${base} text-muted-foreground hover:text-foreground`;
}
