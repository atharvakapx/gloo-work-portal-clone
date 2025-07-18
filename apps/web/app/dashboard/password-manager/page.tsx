import { CreatePassword } from "@/components/password-manager/create-password";
import { RenderPasswords } from "@/components/password-manager/render-passwords";

export default function PasswordManagerPage() {
    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Password Manager</h1>

                <CreatePassword />
            </div>

            <RenderPasswords />
        </div>
    );
}
