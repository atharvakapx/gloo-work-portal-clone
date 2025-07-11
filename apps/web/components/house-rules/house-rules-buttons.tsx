import { Button } from "@gloo-work-portal/ui/components/button";

const data = [
    { label: "Basic Guidelines", href: "#basic-guidelines" },
    { label: "Public Holidays", href: "#public-holidays" },
    { label: "Work Tools", href: "#work-tools" },
    { label: "Singapore Team", href: "#singapore-team" },
    { label: "Remote Teams", href: "#remote-teams" },
    { label: "Raises & Bonuses", href: "#raises-and-bonuses" },
    { label: "Expense Claims", href: "#expense-claims" },
    { label: "Hardware Policy", href: "#hardware-policy" },
];

export function HouseRulesButtons() {
    return (
        <div className="bg-background sticky top-0 z-50 flex w-full items-center justify-center rounded-t-xl p-8 shadow-sm shadow-black/50">
            <div className="grid w-full max-w-5xl grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {data.map((option, idx) => (
                    <Button key={idx} asChild variant="default" size="lg">
                        <a href={option.href}>{option.label}</a>
                    </Button>
                ))}
            </div>
        </div>
    );
}
