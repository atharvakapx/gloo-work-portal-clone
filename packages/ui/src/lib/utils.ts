import { clsx, type ClassValue } from "clsx";
import type { ReactElement, ReactNode } from "react";
import { toast, type ExternalToast } from "sonner";
import { twMerge } from "tailwind-merge";
import { ulid } from "ulid";

function generateId(): string {
    return ulid().toLowerCase();
}

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

type ToastMessage = string | ReactNode;

export class ToastNotification {
    public readonly toastId: string;

    constructor(id?: string) {
        this.toastId = id ?? generateId();
    }

    private getOptions(options?: ExternalToast): ExternalToast {
        return {
            id: this.toastId,
            description: undefined,
            ...options,
        };
    }

    public message(message: ToastMessage, options?: ExternalToast) {
        return toast(message, this.getOptions(options));
    }

    public success(message: ToastMessage, options?: ExternalToast) {
        return toast.success(message, this.getOptions(options));
    }

    public info(message: ToastMessage, options?: ExternalToast) {
        return toast.info(message, this.getOptions(options));
    }

    public warning(message: ToastMessage, options?: ExternalToast) {
        return toast.warning(message, this.getOptions(options));
    }

    public error(message: ToastMessage, options?: ExternalToast) {
        return toast.error(message, this.getOptions(options));
    }

    public loading(message: ToastMessage, options?: ExternalToast) {
        return toast.loading(message, this.getOptions(options));
    }

    public promise<T>(
        promise: Promise<T>,
        messages: {
            loading: ToastMessage;
            success: (data: T) => ToastMessage;
            error: (error: unknown) => ToastMessage;
        },
        options?: ExternalToast
    ) {
        this.loading(messages.loading, options);

        promise
            .then((data) => this.success(messages.success(data), options))
            .catch((error) => this.error(messages.error(error), options));

        return this.toastId;
    }

    public custom(
        component: (id: string | number) => ReactElement,
        options?: ExternalToast
    ) {
        return toast.custom(component, this.getOptions(options));
    }

    public dismiss() {
        return toast.dismiss(this.toastId);
    }
}
