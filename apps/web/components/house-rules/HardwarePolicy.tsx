import { Heading, SubHeading, SubSection } from "./HouseRulesDetails";

const data = {
    ownership: [
        "Hardware ownership belongs to the organization for the first 3 years from purchase date",
        "Upon completion of a 3-year tenure, ownership transfers to you",
        "You're still expected to use that hardware for work",
        "The company will not expect hardware return if your tenure ends after 3 years",
    ],
    remoteTeam: [
        "Will providing hardware improve output quality?",
        "Is the current setup not suitable for expected work production?",
    ],
};

export function HardwarePolicy() {
    return (
        <div
            id="hardware-policy"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Hardware Policy" />

            {/* official hours */}
            <div className="flex flex-col gap-5 rounded-r-2xl border-l-4 border-[#fd2d7d] bg-[#8F3BA21A] p-3 pb-5">
                <h6>
                    <strong>Note:</strong> Our hardware policy formally only
                    applies to non-remote full-time employees in the Singapore
                    office. We may consider provisioning suitable hardware for
                    remote team members on a case-by-case basis.
                </h6>
            </div>

            <div className="flex flex-col gap-5">
                <SubHeading label="MacBook Provision" />

                <p>
                    We will provision a suitable MacBook for you. Our policy is
                    that you should own your own hardware, so we purchase Macs
                    for you on a <strong>36-month loan system.</strong>
                </p>

                <SubSection
                    listData={data.ownership}
                    title="Ownership Structure:"
                    className="text-lg text-[#fd2d7d]"
                />
            </div>

            {/* punctuality policy */}
            <div className="flex flex-col gap-3">
                <SubHeading label="Hardware Upgrades" />

                <p>
                    Hardware upgrade requests are assessed on a case-by-case
                    basis.
                </p>
            </div>

            <SubSection
                listData={data.remoteTeam}
                title="Remote Team Considerations"
            />

            <p className="italic">
                Our general hardware policy is reviewed from time to time and
                may be updated if deemed necessary.
            </p>
        </div>
    );
}
