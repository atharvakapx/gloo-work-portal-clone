import { Heading, SubHeading, SubSection } from "./HouseRulesDetails";

const data = {
    workEnvironment: [
        "You are expected to be at your desk during official working hours (not commuting, running errands, etc.)",
        "If you need to be away, inform your manager and update your Discord status accordingly",
        "If working away from your desk (e.g., from a cafe), please inform your manager beforehand",
        "Ensure your internet connection is stable enough for all necessary work functions",
        "Maintain audio/visual setup that allows everyone to see and hear you clearly",
        "We have a camera on policy for both internal and external calls",
    ],
    communication: [
        "Be responsive on Discord during work hours",
        "Avoid using personal messaging spaces (WhatsApp, Telegram, Viber, SMS) for work-related talk",
        "Ensure you have the team@kapx.co calendar added to your Google Calendars",
    ],
    dailyHuddle: [
        "Sid is our Huddle Master and will lead these sessions",
        "If Sid is not available, Michelle will lead Huddle",
        "Confirm any issues with your day's tasks",
        "Sound out if anything needs to be added to yours or a teammate's task lists",
        "Ensure ClickUp tasks are updated with no overdue tasks",
    ],
    weekend: ["Attend Weekend Checkout at 5:30pm on Fridays"],
    leavePolicy: [
        "18 days/year annual leave entitlement",
        "Apply via your LeaveDates account",
        "Half Day (AM): 9:45am to 1:30pm",
        "Half Day (PM): 2:15pm to 6:30pm",
        "Carried forward days must be utilized within January of the following year",
        "Apply at least a week in advance when possible",
        "For 3+ days leave: Apply at least 2 weeks in advance with manager approval",
        "Compassionate and medical leave must include relevant documentation",
        "Work from holiday and extended no-pay leave considered based on seniority (18+ months) and role requirements",
    ],
    punctuality: [
        "Late without notice: You'll receive a warning",
        "Late again within the same month: Take a half-day off (AM)",
        "Don't show up for Huddle at all: Required to take a half-day off (AM)",
    ],
};

export function BasicGuidelines() {
    return (
        <div
            id="basic-guidelines"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Office Hours & Everyday Work Things" />

            {/* official hours */}
            <div className="flex flex-col gap-5 rounded-r-2xl border-l-4 border-[#fd2d7d] bg-[#8F3BA21A] p-8">
                <SubHeading label="Official Working Hours" />

                <h6>
                    <strong>9:45am - 6:45pm (SGT) -</strong> You&apos;re
                    expected to be online on our Discord server.
                </h6>
            </div>

            <SubSection
                listData={data.workEnvironment}
                title="Work Environment Requirements"
            />

            <SubSection
                listData={data.workEnvironment}
                title="Communication Guidelines"
            />

            <SubSection
                listData={data.workEnvironment}
                title="Daily Huddle - 10:00am (SGT)"
            />

            {/* punctuality policy */}
            <div className="flex flex-col gap-4 rounded-r-2xl border-l-4 border-[#fd2d7d] bg-[#8F3BA21A] p-6">
                <SubHeading
                    className="text-lg text-[#fd2d7d]"
                    label="Punctuality Policy"
                />

                <ul className="list-disc pl-6">
                    {data.punctuality.map((t, idx) => (
                        <li key={idx} className="mb-1 pb-1">
                            {t}
                        </li>
                    ))}
                </ul>
            </div>

            <SubSection
                listData={data.workEnvironment}
                title="Weekend Checkout"
            />

            <SubSection
                listData={data.workEnvironment}
                title="Annual Leave Policy"
            />
        </div>
    );
}
