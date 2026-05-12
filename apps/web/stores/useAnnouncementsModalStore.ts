import { create } from "zustand";

type AnnouncementsModalState = {
    isForcedOpen: boolean;
    forceOpen: (userId?: string) => void;
    close: () => void;
};

function getStorageKey(userId: string): string {
    return `announcements:dismissedUnackedIds:${userId}`;
}

export function clearAnnouncementsDismissal(userId: string): void {
    if (typeof window === "undefined") {
        return;
    }

    try {
        window.sessionStorage.removeItem(getStorageKey(userId));
    } catch (error) {
        console.warn("announcements.dismissal.clear_failed", error);
    }
}

export function markAnnouncementsDismissed(
    userId: string,
    unackedIds: string[]
): void {
    if (typeof window === "undefined") {
        return;
    }

    try {
        window.sessionStorage.setItem(
            getStorageKey(userId),
            JSON.stringify(unackedIds)
        );
    } catch (error) {
        console.warn("announcements.dismissal.write_failed", error);
    }
}

export function getAnnouncementsDismissalSnapshot(
    userId: string
): string[] | null {
    if (typeof window === "undefined") {
        return null;
    }

    let raw: string | null = null;
    try {
        raw = window.sessionStorage.getItem(getStorageKey(userId));
    } catch (error) {
        console.warn("announcements.dismissal.read_failed", error);
        return null;
    }

    if (!raw) {
        return null;
    }

    try {
        const parsed = JSON.parse(raw);

        if (!Array.isArray(parsed)) {
            return null;
        }

        return parsed.filter(
            (value): value is string => typeof value === "string"
        );
    } catch (error) {
        console.warn("announcements.dismissal.parse_failed", error);
        return null;
    }
}

export const useAnnouncementsModalStore = create<AnnouncementsModalState>(
    (set) => ({
        isForcedOpen: false,
        forceOpen: (userId) => {
            if (userId) {
                clearAnnouncementsDismissal(userId);
            }

            set({ isForcedOpen: true });
        },
        close: () => set({ isForcedOpen: false }),
    })
);
