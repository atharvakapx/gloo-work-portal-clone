import { CreateUser } from "@/components/users/create-user";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { columns } from "./columns";
import { dummyUsers } from "./data";

export default function ViewUsersPage() {
    return (
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Users</h1>

                <CreateUser />
            </div>

            <DataTable columns={columns} data={dummyUsers} />
        </div>
    );
}
