import {
    decryptPassword,
    useDecryptPassword,
} from "@/hooks/passwords/useDecryptPassword";
import type { Password } from "@gloo-work-portal/api-types";
import { PASSWORD_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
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

export function RenderPassword({
    data,
    canEdit,
}: {
    data: Password;
    canEdit: boolean;
}) {
    const [showPass, setShowPass] = useState(false);
    const [openUpdate, setOpenUpdate] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [queryEnabled, setQueryEnabled] = useState(false);
    const [isCopying, setIsCopying] = useState(false);
    const hideTimeout = useRef<NodeJS.Timeout | null>(null);
    const toast = useRef(new ToastNotification()).current;
    const [decryptedPass, setDecryptedPass] = useState<null | string>(null);

    // useQuery for decrypting the password, but it will only be enabled when needed
    const {
        data: decryptedPassword,
        isLoading,
        refetch,
    } = useDecryptPassword(data.id, queryEnabled && dialogOpen);

    // Cleanup decrypted password on dialog close
    const handleDialogOpenChange = useCallback((open: boolean) => {
        setDialogOpen(open);

        if (!open) {
            setShowPass(false);
            setDecryptedPass(null);
            setQueryEnabled(false);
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

    // Updated fetchDecryptedPassword that properly waits for the result
    const fetchDecryptedPassword = useCallback(async (): Promise<
        string | null
    > => {
        // If we already have the decrypted password, return it
        if (decryptedPass) {
            return decryptedPass;
        }

        // If query is already resolved and we have data, return it
        if (decryptedPassword?.result.password) {
            setDecryptedPass(decryptedPassword?.result.password);
            return decryptedPassword.result.password;
        }

        // If query is not enabled yet, enable it and wait for result
        if (!queryEnabled) {
            setQueryEnabled(true);
        }

        // Use refetchPassword to get fresh data
        try {
            const response = await decryptPassword(data.id);
            setDecryptedPass(response.result.password);
            return response.result.password;
        } catch (error) {
            console.error("Error fetching decrypted password:", error);
            toast.error("Failed to decrypt password");
            return null;
        }
    }, [decryptedPass, decryptedPassword, queryEnabled, toast, data.id]);

    // Show password handler (fetches password if not already fetched)
    const showPasswordHandler = useCallback(() => {
        if (!showPass && !decryptedPass) {
            fetchDecryptedPassword();
        }
        setShowPass((prevState) => !prevState);
    }, [showPass, decryptedPass, fetchDecryptedPassword]);

    // Fixed copy handler that properly waits for password decryption
    const copyHandler = useCallback(async () => {
        setIsCopying(true);
        try {
            const password = await fetchDecryptedPassword();

            if (password) {
                copyText(password);
            } else {
                toast.error("Failed to get password");
            }
        } catch (error) {
            console.error("Error in copy handler:", error);
            toast.error("Failed to copy password");
        } finally {
            setIsCopying(false);
        }
    }, [fetchDecryptedPassword, copyText, toast]);

    // Update decrypted password once the query resolves
    useEffect(() => {
        if (decryptedPassword?.result.password) {
            setDecryptedPass(decryptedPassword.result.password);
        }
    }, [decryptedPassword]);

    return (
        <>
            <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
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
                    <DialogContent className="bg-card max-w-xl rounded-xl px-6 py-5 shadow-xl">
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

                        {/* Header */}
                        <DialogHeader className="border-border border-b pb-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <DialogTitle className="text-card-foreground text-2xl font-semibold">
                                        {data.name}
                                    </DialogTitle>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <span className="bg-secondary/40 text-secondary rounded-full px-3 py-1 text-xs font-medium">
                                            {Capitalize(data.category)}
                                        </span>
                                        <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs font-medium capitalize">
                                            {Capitalize(data.accessType)}
                                        </span>
                                    </div>
                                </div>

                                {canEdit && (
                                    <Button
                                        onClick={async () => {
                                            if (!decryptedPass) {
                                                await fetchDecryptedPassword();
                                            }
                                            setOpenUpdate(true);
                                        }}
                                        variant="ghost"
                                        size="icon"
                                        className="mr-8"
                                    >
                                        <PencilLine size={16} />
                                    </Button>
                                )}
                            </div>
                        </DialogHeader>

                        {/* Main Grid */}
                        <div className="text-card-foreground grid grid-cols-1 gap-6 py-6 text-sm md:grid-cols-2">
                            {/* URL */}
                            <div className="space-y-1 md:col-span-2">
                                <Label className="text-muted-foreground">
                                    Website
                                </Label>
                                <div className="border-border bg-muted rounded-lg border px-3 py-2 text-sm">
                                    {data.url}
                                </div>
                            </div>

                            {/* Username */}
                            <div className="space-y-1">
                                <Label className="text-muted-foreground">
                                    Username
                                </Label>
                                <div className="border-border bg-muted flex items-center justify-between rounded-lg border px-3 py-2">
                                    <span>{data.username}</span>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={() =>
                                                        copyText(data.username)
                                                    }
                                                    aria-label="Copy username"
                                                >
                                                    <Copy
                                                        size={18}
                                                        className="text-muted-foreground"
                                                    />
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Copy username
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </div>
                            </div>

                            {/* Password */}
                            <div className="col-span-1 space-y-1">
                                <Label className="text-muted-foreground">
                                    Password
                                </Label>
                                <div className="border-border bg-muted flex items-center justify-between rounded-lg border px-3 py-2">
                                    <span>
                                        {isLoading ? (
                                            <Spinner size="xs" />
                                        ) : showPass && decryptedPass ? (
                                            decryptedPass
                                        ) : (
                                            "*************"
                                        )}
                                    </span>
                                    <div className="flex items-center gap-3">
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        onClick={
                                                            showPasswordHandler
                                                        }
                                                        disabled={isLoading}
                                                        aria-label={
                                                            showPass
                                                                ? "Hide password"
                                                                : "Show password"
                                                        }
                                                    >
                                                        {showPass ? (
                                                            <Eye className="text-muted-foreground size-5" />
                                                        ) : (
                                                            <EyeOff className="text-muted-foreground size-5" />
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

                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        onClick={copyHandler}
                                                        disabled={isLoading}
                                                        aria-label="Copy password"
                                                    >
                                                        {isCopying ? (
                                                            <Spinner size="xs" />
                                                        ) : (
                                                            <Copy className="text-muted-foreground size-5" />
                                                        )}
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

                            {/* 2FA */}
                            <div className="space-y-1">
                                <Label className="text-muted-foreground">
                                    2FA
                                </Label>
                                <div className="border-border bg-muted rounded-lg border px-3 py-2 capitalize">
                                    {data.twoFactor || "None"}
                                </div>
                            </div>

                            {/* 2FA Details */}
                            {data.twoFactorDetails && (
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">
                                        2FA Details
                                    </Label>
                                    <div className="border-border bg-muted rounded-lg border px-3 py-2">
                                        {data.twoFactorDetails}
                                    </div>
                                </div>
                            )}
                        </div>

                        {data.additionalNote && (
                            <div className="space-y-2">
                                <Label className="text-muted-foreground">
                                    Additional Note
                                </Label>

                                <div className="border-border bg-muted rounded-lg border px-3 py-2 text-sm">
                                    {data.additionalNote}
                                </div>
                            </div>
                        )}

                        {/* Shared Info */}
                        <div className="border-border text-muted-foreground mt-4 border-t pt-4 text-sm">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <Label className="text-muted-foreground">
                                        Created By
                                    </Label>
                                    <div className="border-border bg-muted mt-1 rounded-lg border px-3 py-2">
                                        {data.createdBy.name}
                                    </div>
                                </div>

                                {data.accessType ===
                                    PASSWORD_ACCESS_TYPES.SHARED_TO_USERS && (
                                    <div>
                                        <Label className="text-muted-foreground">
                                            Shared With
                                        </Label>
                                        <div className="mt-1 flex flex-wrap gap-2">
                                            {data.sharedWithUsers?.length ? (
                                                data.sharedWithUsers.map(
                                                    (user) => (
                                                        <span
                                                            key={user.id}
                                                            className="bg-card-background/80 text-card-foreground rounded-full px-3 py-1 text-xs shadow-sm"
                                                        >
                                                            {user.name}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <div className="border-border bg-muted rounded-lg border px-3 py-2">
                                                    Not shared
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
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
                    onUpdate={() => {
                        setDialogOpen(false);
                        refetch();
                    }}
                />
            )}
        </>
    );
}

// useEffect(() => {
//     if (defaultData) {
//         // eslint-disable-next-line @typescript-eslint/no-unused-vars
//         const { id, decryptedPassword, ...rest } = defaultData;

//         const cleaned = JSON.parse(JSON.stringify(rest));

//         methods.reset(cleaned);
//     }
// }, [defaultData, open]); // eslint-disable-line
