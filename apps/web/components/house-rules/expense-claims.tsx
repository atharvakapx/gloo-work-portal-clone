import { Heading, SubSection } from "./house-rules-details";

const data = {
    timeline: [
        "Claims received before the 20th of each month will be reimbursed on payday (25th of the month)",
        "Reimbursements will be credited to the same bank account where your salary is credited",
    ],
};

export function ExpenseClaims() {
    return (
        <div id="expense-claims" className="flex flex-col gap-5 px-10 py-10">
            <Heading label="Expense Claims" />

            <p>
                Submit all claims via the Submit Expenses app on the{" "}
                <strong> Gloo Work Portal</strong>
            </p>

            <SubSection
                listData={data.timeline}
                title="Reimbursement Timeline"
            />
        </div>
    );
}
