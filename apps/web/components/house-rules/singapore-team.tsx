import { Heading, SubHeading, SubSection } from "./house-rules-details";

const data = {
    wifi: [
        "2nd Floor: KAPX 0201 / 96641048",
        "3rd Floor: KAPX 0301 / 98578347",
    ],
    guestWifi: [
        "2nd Floor: KAPX 0201-Guest / 64CIRCULAR",
        "3rd Floor: KAPX 0301-Guest / 64CIRCULAR",
    ],
    maintenance: [
        "Office is cleaned fortnightly (Friday mornings)",
        "Everyone's responsible for the hygiene of your own workspace",
        "Don't dispose food items in office bins",
        "Bottled water is for guests - use the water dispenser for your consumption",
        "Pantry run happens on the first Monday of every month - submit requests on #sg-office",
    ],
    medicalBenefits: [
        "5x Doctor Consultations per year (offline/online) with medication",
        "2x Mental Wellbeing Consultations per year (online only)",
        "10% off Dental Visits (Royce Dental)",
        "1x Annual Health Screening:",
        [
            "Below 40yo: Executive Screening Package",
            "Above 40yo: Platinum Screening Package",
        ],
    ],
};

export function SingaporeTeam() {
    return (
        <div id="singapore-team" className="flex flex-col gap-5 px-10 py-10">
            <Heading label="Singapore Team" />

            {/* office address */}
            <div className="bg-sidebar-accent flex flex-col gap-4 rounded-2xl px-6 py-10">
                <SubHeading label="Office Address" />

                <h6 className="font-semibold">
                    64 Circular Road #02-01 & #03-01 S(049418)
                </h6>
            </div>

            <div className="flex flex-col gap-3">
                <SubHeading label="Hybrid Working" />
                <p>
                    <strong>Tuesday/Thursday/Friday</strong> are mandatory
                    office days
                </p>
                <p>
                    <strong>Monday/Wednesdays</strong> give you the flexibility
                    to work from home if you can and choose to do so.
                </p>
                <p>
                    You&apos;re expected to be at your desk at{" "}
                    <strong>9:45am</strong> per official work hours. A 5-minute
                    grace period is provided to accommodate morning peak hour
                    rush and traffic
                </p>
            </div>

            <SubSection listData={data.wifi} title="Office WiFi Access" />

            <SubSection
                listData={data.guestWifi}
                title="Office Guest WiFi Access"
            />

            <SubSection
                listData={data.maintenance}
                title="Office Maintenance & Rules"
            />

            {/* official hours */}
            <div className="flex flex-col gap-5">
                <SubHeading label="Medical Benefits" />

                <p>
                    Medical benefits are provided to full-time Singaporean
                    employees once they have passed their probation. All medical
                    benefits are fulfilled via our medical partner: MyCLNQ.
                </p>

                {/* Benefits */}
                <div className="border-primary bg-card-background/10 flex flex-col gap-5 rounded-r-2xl border-l-4 p-8">
                    <SubHeading
                        className="text-primary text-lg"
                        label="Benefits at a Glance:"
                    />

                    <ul className="list-disc pl-6">
                        {data.medicalBenefits.map((item, idx) =>
                            Array.isArray(item) ? (
                                <ul
                                    key={idx}
                                    className="mb-2 list-[circle] pl-6"
                                >
                                    {item.map((subItem, subIdx) => (
                                        <li key={subIdx} className="mb-1">
                                            {subItem}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <li key={idx} className="mb-1 pb-1">
                                    {item}
                                </li>
                            )
                        )}
                    </ul>

                    <p className="italic">
                        Note: Full-time employees joining after a calendar year
                        has commenced will receive pro-rated benefits running
                        from June-December of that calendar year.
                    </p>
                </div>
            </div>
        </div>
    );
}
