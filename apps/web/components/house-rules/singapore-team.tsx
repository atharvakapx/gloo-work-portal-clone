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
        </div>
    );
}
