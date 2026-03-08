import { Capitalize } from "@gloo-work-portal/utils/string";
import { CheckCircle, Clock, Receipt, XCircle } from "lucide-react";

export function getStatusStyles(status: string) {
    switch (status) {
        case "paid":
            return {
                className:
                    "border border-green-500/40 bg-green-500/20 text-green-500",
                icon: <CheckCircle size={12} />,
            };
        case "invoiced":
            return {
                className:
                    "border border-blue-500/40 bg-blue-500/20 text-blue-500",
                icon: <Receipt size={12} />,
            };
        case "hold":
            return {
                className:
                    "border border-yellow-500/40 bg-yellow-500/20 text-yellow-500",
                icon: <Clock size={12} />,
            };
        default:
            return {
                className:
                    "border border-orange-500/40 bg-orange-500/20 text-orange-500",
                icon: <XCircle size={12} />,
            };
    }
}

export function InvoiceStatusBadge({ status }: { status: string }) {
    const styles = getStatusStyles(status);
    return (
        <div
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${styles.className}`}
        >
            {styles.icon}
            <span>{Capitalize(status)}</span>
        </div>
    );
}
