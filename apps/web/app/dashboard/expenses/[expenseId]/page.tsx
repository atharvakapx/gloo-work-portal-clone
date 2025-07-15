import { ExpenseDetails } from "@/components/submit-expenses/expense-details";

export default function page() {
    return (
        <div className="flex max-h-full w-full justify-center overflow-auto">
            <ExpenseDetails />
        </div>
    );
}
