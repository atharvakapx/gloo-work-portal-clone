import { Heading } from "./house-rules-details";

// const data = [
//     { title: "GSuite", subtitle: "All your email inboxes" },
//     { title: "ClickUp", subtitle: "Project & tasks management platform" },
//     { title: "Discord", subtitle: "Communications management platform" },
//     { title: "OneDrive + Office 365", subtitle: "Storage management platform" },
//     { title: "Dashlane", subtitle: "Password management platform" },
//     { title: "LeaveDates", subtitle: "Leave application management platform" },
// ];

export function WorkTools() {
    return (
        <div id="work-tools" className="flex flex-col gap-5 px-10 py-10">
            <Heading label="Work Tools" />

            {/* <p>
                These are the tools you&apos;ll use every day. Please
                familiarize yourself with them:
            </p>

            <div className="flex w-full flex-col gap-4">
                <p className="font-bold">LAST UPDATED: JUNE 2025</p>

                <div className="flex flex-wrap gap-5">
                    {data.map((option, idx) => (
                        <div
                            key={idx}
                            className="bg-sidebar-accent border-chart-3 flex flex-col gap-1 rounded-lg border-l-4 p-6"
                        >
                            <span className="text-primary max-w-40 text-lg font-semibold">
                                {option.title}
                            </span>

                            <span className="text-muted-foreground max-w-40">
                                {option.subtitle}
                            </span>
                        </div>
                    ))}
                </div>
            </div> */}

            <div className="flex flex-col gap-3">
                <p>
                    We predominantly utilise the Google Work Suite as well as
                    our own Gloo Work Portal for our operational needs. Everyone
                    in the company should make the effort to be familiar with
                    these.
                </p>

                <p>
                    Beyond these two basic ones, each team naturally has access
                    to different tools and hardware to assist them in their
                    work, and you can find out more about these by approaching
                    respective team leads or team members should you want to
                    learn more.
                </p>
            </div>
        </div>
    );
}
