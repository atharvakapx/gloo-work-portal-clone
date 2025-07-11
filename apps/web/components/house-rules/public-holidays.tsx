import { Heading } from "./house-rules-details";

const data = [
    "All recognized public holidays will be listed on your LeaveDates account",
    "We attempt to accommodate public holidays important to your geographical and cultural footprints",
];

export function PublicHolidays() {
    return (
        <div
            id="public-holidays"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Public Holidays" />

            <p>
                To ensure minimum impact to client work and resourcing, and for
                fairness across all regional teams, we cap our collective team
                public holiday calendar to <strong>11 days per year,</strong> in
                accordance with Singapore&apos;s Employment Act.
            </p>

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
