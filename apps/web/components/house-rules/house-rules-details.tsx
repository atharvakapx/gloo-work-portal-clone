import { Separator } from "@gloo-work-portal/ui/components/separator";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { BasicGuidelines } from "./basic-guidelines";
import { ExpenseClaims } from "./expense-claims";
import { HardwarePolicy } from "./hardware-policy";
import { PublicHolidays } from "./public-holidays";
import { RaisesBonuses } from "./raises-bonuses";
import { RemoteTeams } from "./remote-teams";
import { SingaporeTeam } from "./singapore-team";
import { WorkTools } from "./work-tools";

export function Heading({ label }: { label: string }) {
    return (
        <div className="mb-5 flex">
            <h2 className="text-primary border-chart-3 border-b-2 pb-3 text-3xl font-bold tracking-tight">
                {label}
            </h2>
        </div>
    );
}

export function SubHeading({
    label,
    className,
}: {
    label: string;
    className?: string;
}) {
    return (
        <h3 className={cn("text-chart-3 text-xl font-semibold", className)}>
            {label}
        </h3>
    );
}

export function SubSection({
    listData,
    title,
    className,
}: {
    title: string;
    listData: string[];
    className?: string;
}) {
    return (
        <div className="flex flex-col gap-3">
            <SubHeading className={className} label={title} />

            <ul className="list-disc pl-6">
                {listData.map((t, idx) => (
                    <li key={idx} className="mb-1 pb-1">
                        {t}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function HouseRulesDetails() {
    return (
        <div className="flex w-full justify-center px-8 pb-8">
            <div className="shadow-accent w-full max-w-5xl rounded-2xl shadow-2xl">
                <BasicGuidelines />

                <Separator />

                <PublicHolidays />

                <Separator />

                <WorkTools />

                <Separator />

                <SingaporeTeam />

                <Separator />

                <RemoteTeams />

                <Separator />

                <RaisesBonuses />

                <Separator />

                <ExpenseClaims />

                <Separator />

                <HardwarePolicy />
            </div>
        </div>
    );
}
