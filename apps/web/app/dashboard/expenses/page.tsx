import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { columns } from "./all/columns";
import { dummyExpenses } from "./all/data";

export default function ExpensesPage() {
    return (
        <div className="flex h-full w-full flex-col gap-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Expenses</h1>
            </div>

            <DataTable
                columns={columns}
                data={dummyExpenses as CreateExpenseSchema[]}
            />
        </div>
    );
}
