import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import logoImg from "@gloo-work-portal/ui/icons/logo.svg";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import Image from "next/image";

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div className={cn("flex flex-col gap-6", className)} {...props}>
            <form>
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-2">
                        <a href="#" className="flex flex-col items-center gap-2 font-medium">
                            <div className="flex size-20 items-center justify-center rounded-md">
                                <Image src={logoImg} alt="Gloo Work Portal" />
                            </div>
                            <span className="sr-only">Gloo Work Portal</span>
                        </a>
                        <h1 className="text-xl font-bold">Welcome to Gloo Work Portal</h1>
                    </div>
                    <div className="flex flex-col gap-6">
                        <div className="grid gap-3">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="Please enter your email"
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full">
                            Login
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}
