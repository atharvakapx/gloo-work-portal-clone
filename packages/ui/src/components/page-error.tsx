import { Button } from "./button";

export function PageError() {
    return (
        <div className="bg-background flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-md text-center">
                <div className="text-primary mx-auto h-12 w-12" />
                <h1 className="text-foreground mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                    Oops, something went wrong!
                </h1>
                <p className="text-muted-foreground my-4">
                    We&apos;re sorry, but an unexpected error has occurred.
                    Please try again later or contact support if the issue
                    persists.
                </p>

                <Button
                    onClick={() => window.history.back()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary inline-flex items-center rounded-md px-4 py-2 text-sm font-medium shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
                >
                    Go Back
                </Button>
            </div>
        </div>
    );
}
