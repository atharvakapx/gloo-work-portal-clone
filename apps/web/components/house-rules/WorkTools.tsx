import { Heading } from "./HouseRulesDetails";

const data = [
    { title: "GSuite", subtitle: "All your email inboxes" },
    { title: "ClickUp", subtitle: "Project & tasks management platform" },
    { title: "Discord", subtitle: "Communications management platform" },
    { title: "OneDrive + Office 365", subtitle: "Storage management platform" },
    { title: "Dashlane", subtitle: "Password management platform" },
    { title: "LeaveDates", subtitle: "Leave application management platform" },
];

export function WorkTools() {
    return (
        <div
            id="work-tools"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Work Tools" />

            <p>
                These are the tools you&apos;ll use every day. Please
                familiarize yourself with them:
            </p>

            <div className="flex w-full flex-col gap-4">
                <p className="font-bold">LAST UPDATED: JUNE 2025</p>

                <div className="flex flex-wrap gap-5">
                    {data.map((option, idx) => (
                        <div
                            key={idx}
                            className="bg-sidebar-accent flex flex-col gap-1 rounded-lg border-l-4 border-[#2149c8] p-6"
                        >
                            <span className="max-w-40 text-lg font-semibold text-[#fd2d7d]">
                                {option.title}
                            </span>

                            <span className="text-muted-foreground max-w-40">
                                {option.subtitle}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
