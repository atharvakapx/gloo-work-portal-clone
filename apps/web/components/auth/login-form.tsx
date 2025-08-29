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
import { GlassCard } from "@/components/ui/glass";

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

            const callbackURL = `${window.location.origin}/dashboard`;

            const res = await signIn.magicLink({
                email: data.email,
                callbackURL,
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
            <GlassCard variant="elevated" className="p-8">
                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="flex flex-col gap-8">
                        <div className="flex flex-col items-center gap-4">
                            <div className="bg-primary/10 flex w-20 items-center justify-center rounded-2xl p-4 shadow-sm">
                                <Image src={logoImg} alt="Gloo Work Portal" />
                            </div>
                            <span className="sr-only">Gloo Work Portal</span>

                            <div className="text-center">
                                <h1 className="text-card-foreground mb-2 text-2xl font-bold">
                                    Welcome to Gloo Work Portal
                                </h1>
                                <p className="text-muted-foreground text-sm">
                                    Enter your email to receive a magic link
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col gap-6">
                            <div className="space-y-3">
                                <Label
                                    htmlFor="email"
                                    className="text-card-foreground font-semibold"
                                >
                                    Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="Please enter your email"
                                    className="bg-card/30 border-border/40 hover:bg-card/50 focus:bg-card/60 transition-colors"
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
                                className="bg-primary hover:bg-primary/90 w-full shadow-lg"
                                isLoading={isLoading}
                            >
                                {isLoading
                                    ? "Sending Magic Link..."
                                    : "Send Magic Link"}
                            </Button>
                        </div>
                    </div>
                </form>
            </GlassCard>
        </div>
    );
}
