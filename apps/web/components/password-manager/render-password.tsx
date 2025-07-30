import { useDecryptPassword } from "@/hooks/passwords/useDecryptPassword";
import type { Password } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@gloo-work-portal/ui/components/dialog";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@gloo-work-portal/ui/components/tooltip";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Copy,
    ExternalLink,
    Eye,
    EyeOff,
    LockKeyhole,
    PencilLine,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { UpdatePassword } from "./update-password";

const AUTO_HIDE_TIMEOUT = 5000; // 5 seconds

export function RenderPassword({ data }: { data: Password }) {
    const [showPass, setShowPass] = useState(false);
    const [openUpdate, setOpenUpdate] = useState(false);
    const { mutateAsync, isPending } = useDecryptPassword();
    const [decryptedPass, setDecryptedPass] = useState<null | string>(null);
    const hideTimeout = useRef<NodeJS.Timeout | null>(null);
    const toast = useRef(new ToastNotification()).current;

    // Cleanup decrypted password on dialog close
    const handleDialogOpenChange = useCallback((open: boolean) => {
        if (!open) {
            setShowPass(false);
            setDecryptedPass(null);
            if (hideTimeout.current) {
                clearTimeout(hideTimeout.current);
            }
        }
    }, []);

    // Auto-hide password after timeout
    useEffect(() => {
        if (showPass && decryptedPass) {
            hideTimeout.current = setTimeout(() => {
                setShowPass(false);
            }, AUTO_HIDE_TIMEOUT);
            return () => {
                if (hideTimeout.current) clearTimeout(hideTimeout.current);
            };
        }
        return;
    }, [showPass, decryptedPass]);

    const copyText = useCallback(
        (text: string) => {
            navigator.clipboard.writeText(text);
            toast.success("Copied to clipboard");
        },
        [toast]
    );

    const fetchDecryptedPassword = useCallback(async () => {
        try {
            const response = await mutateAsync(data.id);
            const password = response.result.password;

            setDecryptedPass(password);
            return password;
        } catch (error) {
            toast.error("Failed to decrypt password", {
                description: getErrorMessage(error),
            });
            return null;
        }
    }, [mutateAsync, data.id, toast]);

    const showPasswordHandler = useCallback(async () => {
        if (!showPass && !decryptedPass) {
            await fetchDecryptedPassword();
        }
        setShowPass((p) => !p);
    }, [showPass, decryptedPass, fetchDecryptedPassword]);

    async function copyHandler() {
        let password = decryptedPass;

        if (!password) {
            password = await fetchDecryptedPassword();
        }

        if (password) {
            copyText(password);
        }
    }

    return (
        <>
            <Dialog onOpenChange={handleDialogOpenChange}>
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

                <TooltipProvider>
                    <DialogContent className="max-w-md">
                        <button
                            style={{
                                opacity: 0,
                                position: "absolute",
                                pointerEvents: "none",
                            }}
                            autoFocus
                            tabIndex={-1}
                            aria-hidden="true"
                        />
                        <DialogHeader className="items-start">
                            <div className="flex items-center gap-4">
                                <DialogTitle>{data.name}</DialogTitle>

                                <Button
                                    onClick={async () => {
                                        if (!decryptedPass) {
                                            await fetchDecryptedPassword();
                                        }
                                        setOpenUpdate(true);
                                    }}
                                    variant="ghost"
                                    size="icon"
                                >
                                    <PencilLine size={16} />
                                </Button>
                            </div>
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
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={() =>
                                                        copyText(data.username)
                                                    }
                                                    className="cursor-pointer"
                                                    aria-label="Copy username"
                                                    tabIndex={-1}
                                                >
                                                    <Copy size={20} />
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Copy username
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </div>
                            </div>

                            {/* password */}
                            <div className="flex flex-col gap-2">
                                <Label>Password</Label>
                                <div className="bg-card border-border flex items-center justify-between gap-3 rounded border p-2">
                                    <span>
                                        {isPending ? (
                                            <Spinner size="xs" />
                                        ) : showPass && decryptedPass ? (
                                            decryptedPass
                                        ) : (
                                            "*************"
                                        )}
                                    </span>
                                    {/* hide | copy buttons */}
                                    <div className="flex items-center gap-3">
                                        {/* show/hide password */}
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        onClick={
                                                            showPasswordHandler
                                                        }
                                                        className="cursor-pointer"
                                                        aria-label={
                                                            showPass
                                                                ? "Hide password"
                                                                : "Show password"
                                                        }
                                                        disabled={isPending}
                                                    >
                                                        {showPass ? (
                                                            <Eye className="text-card-foreground size-5" />
                                                        ) : (
                                                            <EyeOff className="text-card-foreground size-5" />
                                                        )}
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    {showPass
                                                        ? "Hide password"
                                                        : "Show password"}
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>

                                        {/* copy */}
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        onClick={copyHandler}
                                                        className="cursor-pointer"
                                                        aria-label="Copy password"
                                                        disabled={isPending}
                                                        tabIndex={-1}
                                                    >
                                                        <Copy className="text-card-foreground size-5" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    Copy password
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                </div>
                            </div>

                            {/* 2fa requirement */}
                            <div className="flex flex-col gap-2">
                                <Label>2FA Requirement</Label>
                                <div className="bg-card border-border rounded border p-2 capitalize">
                                    {data.twoFactor}
                                </div>
                            </div>

                            {/* 2fa details */}
                            {data.twoFactorDetails && (
                                <div className="flex flex-col gap-2">
                                    <Label>2FA Details</Label>
                                    <div className="bg-card border-border rounded border p-2">
                                        {data.twoFactorDetails}
                                    </div>
                                </div>
                            )}
                        </div>
                    </DialogContent>
                </TooltipProvider>
            </Dialog>

            {decryptedPass && (
                <UpdatePassword
                    setOpen={setOpenUpdate}
                    open={openUpdate}
                    defaultData={{
                        ...data,
                        decryptedPassword: decryptedPass,
                    }}
                />
            )}
        </>
    );
}
