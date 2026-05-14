import {
    APPS,
    APP_ACCESS_TYPES,
    NOTIFICATION_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { appAccessTable, users } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/notifications";
import {
    differenceInCalendarDays,
    isBefore,
    parse,
    setYear,
    startOfDay,
} from "date-fns";
import { and, eq, sql } from "drizzle-orm";

type UpcomingBirthday = {
    id: string;
    name: string;
    birthday: string;
    daysUntil: number;
};

const SGT_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

function getSgtDateString(): string {
    return SGT_DATE_FORMATTER.format(new Date());
}

export async function getUpcomingBirthdays(
    daysAhead: number = 10
): Promise<UpcomingBirthday[]> {
    const today = startOfDay(
        parse(getSgtDateString(), "yyyy-MM-dd", new Date())
    );
    const currentYear = today.getFullYear();

    const usersWithBirthdays = await db
        .select({
            id: users.id,
            name: users.name,
            birthday: users.birthday,
        })
        .from(users)
        .where(sql`${users.birthday} IS NOT NULL`);

    const upcomingBirthdays: UpcomingBirthday[] = [];

    for (const user of usersWithBirthdays) {
        if (!user.birthday) continue;

        // Parse birthday string (YYYY-MM-DD) and set to current year
        const parsedBirthday = parse(user.birthday, "yyyy-MM-dd", new Date());
        let birthdayThisYear = setYear(parsedBirthday, currentYear);

        // If birthday already passed this year, check next year
        if (isBefore(birthdayThisYear, today)) {
            birthdayThisYear = setYear(parsedBirthday, currentYear + 1);
        }

        const daysUntil = differenceInCalendarDays(birthdayThisYear, today);

        if (daysUntil >= 0 && daysUntil <= daysAhead) {
            upcomingBirthdays.push({
                id: user.id,
                name: user.name,
                birthday: user.birthday,
                daysUntil,
            });
        }
    }

    return upcomingBirthdays.sort((a, b) => a.daysUntil - b.daysUntil);
}

async function getLeaveManagerAdmins(): Promise<string[]> {
    const admins = await db
        .select({ userId: appAccessTable.userId })
        .from(appAccessTable)
        .where(
            and(
                eq(appAccessTable.app, APPS.LEAVE_MANAGER),
                eq(appAccessTable.accessType, APP_ACCESS_TYPES.ADMIN)
            )
        );

    return admins.map((a) => a.userId);
}

const REMINDER_DAYS = new Set<number>([10, 1]);

export async function sendBirthdayReminders(): Promise<{
    birthdaysFound: number;
    notificationsSent: number;
}> {
    const upcomingBirthdays = await getUpcomingBirthdays(10);

    const dueBirthdays = upcomingBirthdays.filter((b) =>
        REMINDER_DAYS.has(b.daysUntil)
    );

    if (dueBirthdays.length === 0) {
        return {
            birthdaysFound: upcomingBirthdays.length,
            notificationsSent: 0,
        };
    }

    const adminUserIds = await getLeaveManagerAdmins();

    if (adminUserIds.length === 0) {
        return {
            birthdaysFound: upcomingBirthdays.length,
            notificationsSent: 0,
        };
    }

    let notificationsSent = 0;

    const sgtDate = getSgtDateString();

    for (const birthday of dueBirthdays) {
        const daysText =
            birthday.daysUntil === 0
                ? "today"
                : birthday.daysUntil === 1
                  ? "tomorrow"
                  : `in ${birthday.daysUntil} days`;

        for (const adminId of adminUserIds) {
            if (adminId === birthday.id) continue;

            const notificationId = `ntf_birthday_${adminId}_${birthday.id}_${sgtDate}`;

            await notificationService.sendToUser(adminId, {
                type: NOTIFICATION_TYPES.LEAVES.UPCOMING_BIRTHDAY,
                title: "Upcoming Birthday",
                description: `${birthday.name}'s birthday is ${daysText}!`,
                link: `${API_ENV.WEBAPP_URL}/dashboard/leave-manager`,
                priority: "low",
                notificationId,
            });
            notificationsSent++;
        }
    }

    return {
        birthdaysFound: upcomingBirthdays.length,
        notificationsSent,
    };
}
