import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { columns } from "./all/columns";
import { dummyExpenses } from "./all/data";

export default function ExpensesPage() {
    return (
        <div className="h-full w-full p-8">
            <DataTable
                columns={columns}
                data={dummyExpenses as CreateExpenseSchema[]}
            />
        </div>
    );
}
