"use client";

import { signIn } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import logoImg from "@gloo-work-portal/ui/icons/logo.svg";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    loginSchema,
    type LoginSchema,
} from "@gloo-work-portal/validators/login";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { useBoolean } from "usehooks-ts";

export function LoginForm({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const {
        value: isLoading,
        setTrue: startLoading,
        setFalse: stopLoading,
    } = useBoolean();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginSchema>({
        resolver: zodResolver(loginSchema),
    });

    async function onSubmit(data: LoginSchema) {
        const toast = new ToastNotification("login-form");

        try {
            startLoading();

            toast.loading("Sending magic link...");

            const res = await signIn.magicLink({
                email: data.email,
                callbackURL:
                    process.env.NODE_ENV === "production"
                        ? "https://app.gloo.work/dashboard"
                        : "http://localhost:3000/dashboard",
            });

            if (res.error) {
                throw new Error(res.error.message);
            }

            toast.success("Magic link sent to your email");
        } catch (error) {
            toast.error("Error logging in", {
                description: getErrorMessage(error),
            });
        } finally {
            stopLoading();
        }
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
                        <Button
                            type="submit"
                            className="w-full"
                            isLoading={isLoading}
                        >
                            Login
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}
