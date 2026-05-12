import { auth } from "@gloo-work-portal/auth";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import * as Sentry from "@sentry/node";
import { Hono } from "hono";
import type { HonoVariables } from "../types";
import { adminBlockOutDatesRoutes } from "./admin/block-out-dates/route";
import { adminLeavesRoutes } from "./admin/leaves/route";
import { adminPublicHolidaysRoutes } from "./admin/public-holidays/route";
import { adminTeamRulesRoutes } from "./admin/team-rules/route";
import { adminTimeManagerRoutes } from "./admin/time-manager/route";
import { announcementsRoutes } from "./announcements/route";
import { authRoutes } from "./auth/route";
import { calendarGoogleRoutes } from "./calendar/google/route";
import { googleCalendarWebhookRoutes } from "./calendar/google/webhook/route";
import { campaignStatsRoutes } from "./campaign/analytics/route";
import { campaignsRoutes } from "./campaign/route";
import { cashflowRoutes } from "./cashflow/route";
import { adminDashboardRoutes, userDashboardRoutes } from "./dashboard/route";
import { clientsProjectsRoutes } from "./clients/projects/route";
import { clientsRoutes } from "./clients/route";
import { costsRoutes } from "./costs/route";
import { departmentsRoutes } from "./departments/route";
import { expensesRoutes } from "./expenses/route";
import { leadAnalyticsRoutes } from "./leads/analytics/route";
import { leadsRoutes } from "./leads/route";
import { leavesRoutes } from "./leaves/route";
import { passwordCategoriesRoutes } from "./password-categories/route";
import { passwordsRoutes } from "./passwords/route";
import { projectsAccessRoutes } from "./projects/access/route";
import { projectsRoutes } from "./projects/route";
import { projectsExpensesRoutes } from "./projects/expenses/route";
import { projectsSubmissionsRoutes } from "./projects/submissions/route";
import { projectsTasksRoutes } from "./projects/tasks/route";
import { quotationsRoutes } from "./quotations/route";
import { serviceCategoriesRoutes } from "./service-categories/route";
import { servicesRoutes } from "./services/route";
import { taskTemplateCategoriesRoutes } from "./task-template-categories/route";
import { templateSubtasksRoutes } from "./task-templates/subtasks/route";
import { taskTemplatesRoutes } from "./task-templates/route";
import { taskLogsRoutes } from "./tasks/logs/route";
import { taskNotesRoutes } from "./tasks/notes/route";
import { tasksRoutes } from "./tasks/route";
import { taskSubmissionsRoutes } from "./tasks/submissions/route";
import { teamDirectoryRoutes } from "./team-directory/route";
import { teamRulesRoutes } from "./team-rules/route";
import { timeEntriesRoutes } from "./time-entries/route";
import { uploadsRoutes } from "./uploads/route";
import { userAccessRoutes } from "./users/access/route";
import { usersExpensesRoutes } from "./users/expenses/route";
import { usersNotificationsRoutes } from "./users/notifications/route";
import { usersPasswordsRoutes } from "./users/passwords/route";
import { usersProjectsRoutes } from "./users/projects/route";
import { userResponseRequestsRoutes } from "./users/response-requests/route";
import { usersRoutes } from "./users/route";
import { usersTimeEntriesRoutes } from "./users/time-entries/route";

const v1Routes = new Hono<{ Variables: HonoVariables }>();

v1Routes.use("*", async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
        Sentry.setUser(null);
        return next();
    }

    c.set("user", session.user);
    c.set("session", session.session);

    Sentry.setUser({
        id: session.user.id,
        email: session.user.email,
        username: session.user.name,
    });

    return next();
});

v1Routes.get("/", (c) => {
    return c.json(
        getSuccessApiResponse(
            { message: "All systems are operational!" },
            "API is running successfully!"
        )
    );
});

// General health check endpoint
v1Routes.get("/health", (c) => {
    return c.json(
        getSuccessApiResponse(
            {
                api: "healthy",
                timestamp: new Date().toISOString(),
            },
            "Health Check Successful"
        )
    );
});

v1Routes.route("/", authRoutes);
v1Routes.route("/", expensesRoutes);
v1Routes.route("/", uploadsRoutes);
v1Routes.route("/", usersExpensesRoutes);
v1Routes.route("/", usersRoutes);
v1Routes.route("/", userAccessRoutes);
v1Routes.route("/", passwordsRoutes);
v1Routes.route("/", usersPasswordsRoutes);
v1Routes.route("/", clientsRoutes);
v1Routes.route("/", clientsProjectsRoutes);
v1Routes.route("/", projectsRoutes);
v1Routes.route("/", usersProjectsRoutes);
v1Routes.route("/", projectsAccessRoutes);
v1Routes.route("/", projectsSubmissionsRoutes);
v1Routes.route("/", leadsRoutes);
v1Routes.route("/", leadAnalyticsRoutes);
v1Routes.route("/", campaignsRoutes);
v1Routes.route("/", campaignStatsRoutes);
v1Routes.route("/", departmentsRoutes);
v1Routes.route("/", timeEntriesRoutes);
v1Routes.route("/", usersTimeEntriesRoutes);
v1Routes.route("/", userResponseRequestsRoutes);
v1Routes.route("/", passwordCategoriesRoutes);
v1Routes.route("/", costsRoutes);
v1Routes.route("/", cashflowRoutes);
v1Routes.route("/", serviceCategoriesRoutes);
v1Routes.route("/", servicesRoutes);
v1Routes.route("/", quotationsRoutes);
v1Routes.route("/", usersNotificationsRoutes);
v1Routes.route("/", projectsExpensesRoutes);
v1Routes.route("/", projectsTasksRoutes);
v1Routes.route("/", tasksRoutes);
v1Routes.route("/", taskNotesRoutes);
v1Routes.route("/", taskSubmissionsRoutes);
v1Routes.route("/", taskLogsRoutes);
v1Routes.route("/", taskTemplateCategoriesRoutes);
v1Routes.route("/", taskTemplatesRoutes);
v1Routes.route("/", templateSubtasksRoutes);
v1Routes.route("/", calendarGoogleRoutes);
v1Routes.route("/", googleCalendarWebhookRoutes);
v1Routes.route("/", leavesRoutes);
v1Routes.route("/", adminLeavesRoutes);
v1Routes.route("/", adminPublicHolidaysRoutes);
v1Routes.route("/", adminBlockOutDatesRoutes);
v1Routes.route("/", teamDirectoryRoutes);
v1Routes.route("/", teamRulesRoutes);
v1Routes.route("/", adminTeamRulesRoutes);
v1Routes.route("/", adminTimeManagerRoutes);
v1Routes.route("/", userDashboardRoutes);
v1Routes.route("/", adminDashboardRoutes);
v1Routes.route("/", announcementsRoutes);

export { v1Routes };
