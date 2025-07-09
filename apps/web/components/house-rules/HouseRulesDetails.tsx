import { cn } from "@gloo-work-portal/ui/lib/utils";
import { BasicGuidelines } from "./BasicGuidelines";
import { ExpenseClaims } from "./ExpenseClaims";
import { HardwarePolicy } from "./HardwarePolicy";
import { PublicHolidays } from "./PublicHolidays";
import { RaisesBonuses } from "./RaisesBonuses";
import { RemoteTeams } from "./RemoteTeams";
import { SingaporeTeam } from "./SingaporeTeam";
import { WorkTools } from "./WorkTools";

export function Heading({ label }: { label: string }) {
    return (
        <div className="mb-5">
            <h2 className="inline border-b-2 border-[#2149c8] pb-3 text-3xl font-bold text-[#fd2d7d]">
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
        <h3 className={cn("text-xl font-semibold text-[#2149c8]", className)}>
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
        <div className="flex w-full flex-1 justify-center px-8 pb-8">
            <div className="shadow-accent w-full max-w-5xl rounded-2xl bg-white shadow-2xl">
                <BasicGuidelines />

                <hr />

                <PublicHolidays />

                <hr />

                <WorkTools />

                <hr />

                <SingaporeTeam />

                <hr />

                <RemoteTeams />

                <hr />

                <RaisesBonuses />

                <hr />

                <ExpenseClaims />

                <hr />

                <HardwarePolicy />
            </div>
        </div>
    );
}
