"use client";

import { signIn, useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import logoImg from "@gloo-work-portal/ui/icons/logo.svg";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { arktypeResolver } from "@hookform/resolvers/arktype";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { type LoginSchema, loginSchema } from "../../lib/validators";

export function LoginForm({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { data: session } = useSession();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginSchema>({
        resolver: arktypeResolver(loginSchema),
    });

    async function onSubmit(data: LoginSchema) {
        await signIn.magicLink({
            email: data.email,
            callbackURL: "http://localhost:3000/dashboard",
        });
    }

    if (session) {
        return <div>Logged in as {session.user.email}</div>;
    }

    return (
        <div className={cn("flex flex-col gap-6", className)} {...props}>
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex w-20 items-center justify-center rounded-md">
                            <Image src={logoImg} alt="Gloo Work Portal" />
                        </div>
                        <span className="sr-only">Gloo Work Portal</span>

                        <h1 className="text-xl font-bold">
                            Welcome to Gloo Work Portal
                        </h1>
                    </div>
                    <div className="flex flex-col gap-6">
                        <div className="grid gap-3">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="Please enter your email"
                                {...register("email")}
                            />
                            {errors.email && (
                                <p className="text-sm text-red-500">
                                    {errors.email.message}
                                </p>
                            )}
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
