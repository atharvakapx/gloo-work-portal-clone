import { CreatePassword } from "@/components/password-manager/create-password";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { dummyUsers } from "../users/data";
import { columns } from "./columns";

export default function PasswordManagerPage() {
    return (
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Password Manager</h1>

                <CreatePassword />
            </div>

            <DataTable columns={columns} data={dummyUsers} />
        </div>
    );
}
