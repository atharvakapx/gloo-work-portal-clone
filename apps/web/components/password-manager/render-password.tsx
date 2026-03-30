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
    canDelete,
}: {
    data: Password;
    canEdit: boolean;
    canDelete: boolean;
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
    } = useDecryptPassword(
        data.id,
        data.isPasswordRequired && queryEnabled && dialogOpen
    );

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
        if (!data.isPasswordRequired) {
            return null;
        }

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
    }, [
        decryptedPass,
        decryptedPassword,
        queryEnabled,
        toast,
        data.id,
        data.isPasswordRequired,
    ]);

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
                    <div className="bg-card/50 border-border/50 hover:border-primary/40 hover:bg-card/80 group relative flex h-[220px] cursor-pointer flex-col rounded-2xl border shadow-sm backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg">
                        {/* Card Header - Fixed height */}
                        <div className="flex w-full items-start justify-between gap-3 p-5 sm:p-6">
                            <div className="flex min-w-0 flex-1 items-center gap-4">
                                <div className="from-primary/20 to-primary/10 border-primary/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br transition-transform duration-200 group-hover:scale-110 sm:h-12 sm:w-12">
                                    <LockKeyhole
                                        className="text-primary group-hover:text-primary"
                                        size={18}
                                    />
                                </div>
                                <h3 className="text-card-foreground group-hover:text-primary line-clamp-2 min-w-0 text-base font-bold transition-colors duration-200 sm:text-lg">
                                    {data.name}
                                </h3>
                            </div>
                            {/* Category Badge */}
                            {data.category && (
                                <span className="bg-primary/10 text-primary border-primary/20 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold">
                                    {Capitalize(data.category)}
                                </span>
                            )}
                        </div>
                        {/* Card Body - Fixed height */}
                        <div className="flex w-full min-w-0 flex-1 flex-col items-start space-y-3 px-5 pb-5 sm:px-6 sm:pb-6">
                            {/* URL */}
                            <div className="text-muted-foreground group-hover:text-card-foreground bg-muted/30 flex w-full min-w-0 items-center gap-3 rounded-lg p-3 text-sm transition-colors duration-200">
                                <ExternalLink
                                    size={14}
                                    className="text-primary/70 shrink-0"
                                />
                                <span className="min-w-0 truncate font-medium">
                                    {data.url}
                                </span>
                            </div>
                            {/* Username */}
                            <div className="text-muted-foreground group-hover:text-card-foreground flex w-full min-w-0 items-center gap-3 text-sm transition-colors duration-200">
                                <div className="bg-primary/20 h-3 w-3 shrink-0 rounded-full"></div>
                                <span className="min-w-0 truncate">
                                    {data.username}
                                </span>
                            </div>
                        </div>
                        {/* Hover indicator */}
                        <div className="absolute right-4 top-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <div className="bg-primary h-2 w-2 animate-pulse rounded-full"></div>
                        </div>
                    </div>
                </DialogTrigger>

                <TooltipProvider>
                    <DialogContent className="bg-card/95 border-border/50 max-w-2xl rounded-2xl border px-8 py-6 shadow-2xl backdrop-blur-sm">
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
                        <DialogHeader className="border-border/30 border-b pb-6">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="from-primary/20 to-primary/10 border-primary/20 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br">
                                        <LockKeyhole
                                            className="text-primary"
                                            size={24}
                                        />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-card-foreground mb-3 text-2xl font-bold">
                                            {data.name}
                                        </DialogTitle>
                                        <div className="flex flex-wrap gap-2">
                                            {data.category && (
                                                <span className="bg-primary/10 text-primary border-primary/20 rounded-full border px-4 py-1.5 text-sm font-semibold">
                                                    {Capitalize(data.category)}
                                                </span>
                                            )}

                                            <span className="bg-muted/50 text-muted-foreground border-muted rounded-full border px-4 py-1.5 text-sm font-medium capitalize">
                                                {Capitalize(data.accessType)}
                                            </span>
                                        </div>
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
                                        className="hover:bg-primary/10 hover:border-primary/20 h-10 w-10 rounded-xl border border-transparent transition-all duration-200"
                                    >
                                        <PencilLine size={18} />
                                    </Button>
                                )}
                            </div>
                        </DialogHeader>

                        {/* Main Grid */}
                        <div className="text-card-foreground grid grid-cols-1 gap-6 py-8 text-sm md:grid-cols-2">
                            {/* URL */}
                            <div className="space-y-3 md:col-span-2">
                                <Label className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
                                    <ExternalLink
                                        size={14}
                                        className="text-primary/70"
                                    />
                                    Website
                                </Label>
                                <div className="bg-muted/30 border-border/50 flex items-center justify-between rounded-xl border px-4 py-3">
                                    <span className="mr-3 truncate text-sm font-medium">
                                        {data.url}
                                    </span>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={() =>
                                                        window.open(
                                                            data.url,
                                                            "_blank",
                                                            "noopener,noreferrer"
                                                        )
                                                    }
                                                    className="hover:bg-primary/10 shrink-0 rounded-lg p-1 transition-colors duration-200"
                                                    aria-label="Open website in new tab"
                                                >
                                                    <ExternalLink
                                                        size={16}
                                                        className="text-primary/70"
                                                    />
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Open in new tab
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </div>
                            </div>

                            {/* Username */}
                            <div className="space-y-3">
                                <Label className="text-muted-foreground text-sm font-medium">
                                    Username
                                </Label>
                                <div className="bg-muted/30 border-border/50 flex items-center justify-between rounded-xl border px-4 py-3">
                                    <span className="font-medium">
                                        {data.username}
                                    </span>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button
                                                    onClick={() =>
                                                        copyText(data.username)
                                                    }
                                                    className="hover:bg-primary/10 rounded-lg p-1 transition-colors duration-200"
                                                    aria-label="Copy username"
                                                >
                                                    <Copy
                                                        size={16}
                                                        className="text-primary/70"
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

                            {/* isPasswordRequired */}
                            <div className="space-y-3">
                                <Label className="text-muted-foreground text-sm font-medium">
                                    Requires Password
                                </Label>
                                <div className="bg-muted/30 border-border/50 rounded-xl border px-4 py-3 font-medium capitalize">
                                    {data.isPasswordRequired ? "Yes" : "No"}
                                </div>
                            </div>

                            {/* Password */}
                            {data.password && (
                                <div className="col-span-1 space-y-3">
                                    <Label className="text-muted-foreground text-sm font-medium">
                                        Password
                                    </Label>
                                    <div className="bg-muted/30 border-border/50 flex items-center justify-between rounded-xl border px-4 py-3">
                                        <span className="font-medium">
                                            {isLoading ? (
                                                <Spinner size="xs" />
                                            ) : showPass && decryptedPass ? (
                                                decryptedPass
                                            ) : (
                                                "*************"
                                            )}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <button
                                                            onClick={
                                                                showPasswordHandler
                                                            }
                                                            disabled={isLoading}
                                                            className="hover:bg-primary/10 rounded-lg p-1 transition-colors duration-200"
                                                            aria-label={
                                                                showPass
                                                                    ? "Hide password"
                                                                    : "Show password"
                                                            }
                                                        >
                                                            {showPass ? (
                                                                <Eye className="text-primary/70 size-4" />
                                                            ) : (
                                                                <EyeOff className="text-primary/70 size-4" />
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
                                                            onClick={
                                                                copyHandler
                                                            }
                                                            disabled={isLoading}
                                                            className="hover:bg-primary/10 rounded-lg p-1 transition-colors duration-200"
                                                            aria-label="Copy password"
                                                        >
                                                            {isCopying ? (
                                                                <Spinner size="xs" />
                                                            ) : (
                                                                <Copy className="text-primary/70 size-4" />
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
                            )}

                            {/* 2FA */}
                            <div className="space-y-3">
                                <Label className="text-muted-foreground text-sm font-medium">
                                    2FA
                                </Label>
                                <div className="bg-muted/30 border-border/50 rounded-xl border px-4 py-3 font-medium capitalize">
                                    {data.twoFactor || "None"}
                                </div>
                            </div>

                            {/* 2FA Details */}
                            {data.twoFactorDetails && (
                                <div className="space-y-3">
                                    <Label className="text-muted-foreground text-sm font-medium">
                                        2FA Details
                                    </Label>
                                    <div className="bg-muted/30 border-border/50 rounded-xl border px-4 py-3 font-medium">
                                        {data.twoFactorDetails}
                                    </div>
                                </div>
                            )}
                        </div>

                        {data.additionalNote && (
                            <div className="mt-6 space-y-3">
                                <Label className="text-muted-foreground text-sm font-medium">
                                    Additional Note
                                </Label>
                                <div className="bg-muted/30 border-border/50 rounded-xl border px-4 py-3 text-sm font-medium">
                                    {data.additionalNote}
                                </div>
                            </div>
                        )}

                        {/* Shared Info */}
                        <div className="border-border/30 text-muted-foreground mt-8 border-t pt-6 text-sm">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-3">
                                    <Label className="text-muted-foreground text-sm font-medium">
                                        Created By
                                    </Label>
                                    <div className="bg-muted/30 border-border/50 rounded-xl border px-4 py-3 font-medium">
                                        {data.createdBy.name}
                                    </div>
                                </div>

                                {data.accessType ===
                                    PASSWORD_ACCESS_TYPES.SHARED_TO_USERS && (
                                    <div className="space-y-3">
                                        <Label className="text-muted-foreground text-sm font-medium">
                                            Shared With
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {data.sharedWithUsers?.length ? (
                                                data.sharedWithUsers.map(
                                                    (user) => (
                                                        <span
                                                            key={user.id}
                                                            className="bg-primary/10 text-primary border-primary/20 rounded-full border px-3 py-1.5 text-xs font-semibold"
                                                        >
                                                            {user.name}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <div className="bg-muted/30 border-border/50 text-muted-foreground rounded-xl border px-4 py-3 font-medium">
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

            <UpdatePassword
                canDelete={canDelete}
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
                onDelete={() => {
                    setDialogOpen(false);
                    refetch();
                }}
            />
        </>
    );
}
