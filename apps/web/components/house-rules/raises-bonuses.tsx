import { Heading } from "./house-rules-details";

const data = [
    "All salary increments will be applied from the start of Q2 of the year onwards (1st April)",
    "Performance bonuses, where applicable, will be paid in February (along with your February salary) to employees who have been employed with the company for at least 1 year",
];

export function RaisesBonuses() {
    return (
        <div
            id="raises-and-bonuses"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Raises & Bonuses" />

            <div className="border-primary bg-card-background/10 flex flex-col gap-5 rounded-r-2xl border-l-4 p-8">
                <h6>
                    <strong>Important:</strong> Salary increments and bonuses
                    are not guaranteed and will be offered based on your
                    performance across the previous year, as well as the
                    company&apos;s growth and financial health.
                </h6>
            </div>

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
