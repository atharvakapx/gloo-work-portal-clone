import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@gloo-work-portal/ui/components/dialog";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { CreatePasswordSchema } from "@gloo-work-portal/validators/password";
import { Copy, ExternalLink, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useState } from "react";

export function RenderPassword({ data }: { data: CreatePasswordSchema }) {
    const [showPass, setShowPass] = useState(false);

    function copyText(text: string) {
        navigator.clipboard.writeText(text);
    }

    function showPasswordHandler() {
        setShowPass((p) => !p);
    }

    return (
        <Dialog>
            <DialogTrigger>
                <div className="border-border bg-card hover:border-primary/30 group relative flex h-full cursor-pointer flex-col justify-between rounded-xl border shadow-sm transition-all duration-200 hover:shadow-md">
                    {/* Card Header */}
                    <div className="flex w-full items-center justify-between gap-2 p-5">
                        <div className="flex w-full items-center gap-3">
                            <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-lg">
                                <LockKeyhole
                                    className="text-primary"
                                    size={20}
                                />
                            </div>

                            <h3 className="text-card-foreground text-start text-base font-semibold">
                                {data.name}
                            </h3>
                        </div>

                        {/* Category Badge */}
                        <span className="bg-secondary/20 text-foreground rounded-full px-3 py-1 text-xs font-medium">
                            {Capitalize(data.category)}
                        </span>
                    </div>

                    {/* Card Body */}
                    <div className="flex w-full flex-col items-start px-5 pb-5">
                        {/* URL */}
                        <div className="text-muted-foreground group-hover:text-primary flex items-center gap-2 truncate text-sm transition-colors duration-150">
                            <ExternalLink size={14} className="shrink-0" />
                            <span className="truncate">{data.url}</span>
                        </div>

                        {/* Username small hint */}
                        <div className="text-muted-foreground mt-2 text-xs">
                            {data.username}
                        </div>
                    </div>
                </div>
            </DialogTrigger>

            <DialogContent className="max-w-md">
                <DialogHeader className="items-start">
                    <DialogTitle>{data.name}</DialogTitle>

                    <span className="bg-secondary/20 text-foreground rounded-full px-3 py-1 text-xs font-medium">
                        {Capitalize(data.category)}
                    </span>
                </DialogHeader>

                <div className="flex flex-col gap-6">
                    {/* url */}
                    <div className="flex flex-col gap-2">
                        <Label>URL</Label>
                        <div className="bg-card border-border rounded border p-2">
                            {data.url}
                        </div>
                    </div>

                    {/* username */}
                    <div className="flex flex-col gap-2">
                        <Label>Username</Label>
                        <div className="bg-card border-border flex items-center justify-between rounded border p-2">
                            <span>{data.username}</span>

                            <button
                                onClick={() => copyText(data.username)}
                                className="cursor-pointer"
                            >
                                <Copy size={20} />
                            </button>
                        </div>
                    </div>

                    {/* password */}
                    <div className="flex flex-col gap-2">
                        <Label>Password</Label>
                        <div className="bg-card border-border flex items-center justify-between rounded border p-2">
                            <span>
                                {showPass ? "*************" : data.password}
                            </span>

                            {/* hide | copy buttons */}
                            <div className="flex items-center gap-3">
                                {/* show/hide password */}
                                <button
                                    onClick={showPasswordHandler}
                                    className="cursor-pointer"
                                >
                                    {showPass ? (
                                        <Eye className="text-card-foreground size-5" />
                                    ) : (
                                        <EyeOff className="text-card-foreground size-5" />
                                    )}
                                </button>

                                {/* copy */}
                                <button
                                    onClick={() => copyText(data.password)}
                                    className="cursor-pointer"
                                >
                                    <Copy className="text-card-foreground size-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 2fa requirement */}
                    <div className="flex flex-col gap-2">
                        <Label>2FA Requirement</Label>
                        <div className="bg-card border-border rounded border p-2 capitalize">
                            {data.authenticationMethod}
                        </div>
                    </div>

                    {/* 2fa details */}
                    <div className="flex flex-col gap-2">
                        <Label>2FA Details</Label>
                        <div className="bg-card border-border rounded border p-2">
                            {data.twoFactorDetails}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
