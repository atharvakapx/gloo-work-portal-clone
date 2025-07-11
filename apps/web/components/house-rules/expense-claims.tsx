import { Heading, SubSection } from "./house-rules-details";

const data = {
    requirement: [
        "Subject Line: EXPENSE CLAIM - [NAME] - MMMYY",
        "File Format: JPG, PNG, or PDF",
        "Naming Convention: DDMMYYY-CURRENCY123-45 (e.g., 31122023-SGD56-78.png)",
        "For SG Team: If your receipt has GST, add '-GST' at the end (e.g., 31122023-SGD56-78-GST.png)",
    ],
    timeline: [
        "Claims received before the 20th of each month will be reimbursed on payday (25th of the month)",
        "Reimbursements will be credited to the same bank account where your salary is credited",
    ],
};

export function ExpenseClaims() {
    return (
        <div
            id="expense-claims"
            className="flex scroll-mt-40 flex-col gap-5 px-10 py-10"
        >
            <Heading label="Expense Claims" />

            <p>
                Submit all claims (receipts/screenshots of expense) to
                <strong> finance@kapx.co</strong>
            </p>

            <SubSection
                className="text-primary text-lg"
                listData={data.requirement}
                title="Email Requirements:"
            />

            <SubSection
                listData={data.timeline}
                title="Reimbursement Timeline"
            />
        </div>
    );
}
