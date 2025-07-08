import { ThemeToggle } from "@gloo-work-portal/ui/components/theme-toggle";
import logoImg from "@gloo-work-portal/ui/icons/logo.svg";
import Image from "next/image";

export function Header() {
    return (
        <header className="flex items-center justify-between px-4 py-2">
            <div className="flex w-24 items-center gap-2">
                <Image src={logoImg} alt="Gloo Work Portal" />
            </div>

            <div className="flex items-center gap-2">
                <ThemeToggle />
            </div>
        </header>
    );
}
