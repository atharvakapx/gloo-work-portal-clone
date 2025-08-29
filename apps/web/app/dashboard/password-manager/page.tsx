import { CreatePassword } from "@/components/password-manager/create-password";
import { UserPasswordsPage } from "@/components/password-manager/user-passwords-page";

export default function PasswordManagerPage() {
    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Password Manager</h1>
                <CreatePassword />
            </div>

            <UserPasswordsPage />
        </>
    );
}
