import type { NotificationTypeValue } from "@gloo-work-portal/types/db";
import {
    AlertCircle,
    Bell,
    Briefcase,
    CheckCircle,
    Clock,
    DollarSign,
    FolderKanban,
    Key,
    Megaphone,
    Target,
    Users,
    XCircle,
} from "lucide-react";

type NotificationIconProps = {
    type: NotificationTypeValue;
};

export function NotificationIcon({ type }: NotificationIconProps) {
    // Client notifications
    if (type.startsWith("client_")) {
        return <Briefcase className="text-primary size-4" />;
    }

    // User notifications
    if (type.startsWith("new_user_")) {
        return <Users className="text-primary size-4" />;
    }

    // Project notifications
    if (type.startsWith("project_") || type.startsWith("team_member_")) {
        if (type.includes("removed")) {
            return <FolderKanban className="text-destructive size-4" />;
        }
        return <FolderKanban className="text-primary size-4" />;
    }

    // Password notifications
    if (type.startsWith("password_")) {
        return <Key className="text-primary size-4" />;
    }

    // Expense notifications
    if (type.startsWith("expense_")) {
        if (type.includes("approved") || type.includes("paid")) {
            return <CheckCircle className="text-primary size-4" />;
        }
        return <DollarSign className="text-primary size-4" />;
    }

    // Cost notifications
    if (type.startsWith("cost_")) {
        if (type.includes("reminder")) {
            return <AlertCircle className="text-secondary size-4" />;
        }
        return <DollarSign className="text-primary size-4" />;
    }

    // Lead notifications
    if (type.startsWith("lead_")) {
        return <Target className="text-primary size-4" />;
    }

    // Campaign notifications
    if (type.startsWith("campaign_")) {
        return <Megaphone className="text-primary size-4" />;
    }

    // Time entry notifications
    if (type.startsWith("time_entry_")) {
        if (type.includes("rejected")) {
            return <XCircle className="text-destructive size-4" />;
        }
        return <Clock className="text-primary size-4" />;
    }

    // Default fallback
    return <Bell className="text-muted-foreground size-4" />;
}
