import { cn } from "../lib/utils";
import { Spinner } from "./spinner";

export function PageLoading({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                "flex h-full w-full flex-1 items-center justify-center py-12",
                className
            )}
        >
            <Spinner />
        </div>
    );
}
