import { Heading } from "./house-rules-details";

const data = [
    "Remote Working Hours: 9:45am - 6:45pm SGT",
    "All administrative requests are managed by your respective Managers",
];

export function RemoteTeams() {
    return (
        <div
            id="remote-teams"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Remote Teams" />

            <ul className="list-disc pl-6">
                {data.map((t, idx) => (
                    <li key={idx} className="mb-1 pb-1">
                        {t}
                    </li>
                ))}
            </ul>
        </div>
    );
}
