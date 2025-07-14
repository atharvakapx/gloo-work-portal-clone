import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { columns } from "./columns";
import { dummyExpenses } from "./data";

export default function ViewExpensesPage() {
    return (
        <div className="h-full w-full p-8">
            <DataTable
                columns={columns}
                data={dummyExpenses as CreateExpenseSchema[]}
            />
        </div>
    );
}
