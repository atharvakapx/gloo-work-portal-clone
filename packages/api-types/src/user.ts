import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    AppAccessTypeValue,
    AppValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import type { Notification } from "./notification.ts";
import type { Task } from "./task.ts";

export type UserImage =
    | {
          id: string;
          key: string;
          isPublic: boolean;
          url: string;
      }
    | {
          id: string | null;
          key: string | null;
          isPublic: boolean | null;
          url: null;
      };

export type User = {
    id: string;
    type: UserTypeValue;
    role: string | null;
    baseCostPerHour: number | null;
    agencyCostPerHour: number | null;
    country: string | null;
    description: string | null;
    discordUsername: string | null;
    email: string;
    emailVerified: boolean;
    phone: string | null;
    name: string;
    title: string | null;
    birthday: string | null;
    availableHoursPerMonth: number | null;
    startDate: string | null;
    managers: { id: string; name: string }[];
    image: UserImage;
    hasGoogleCalendar?: boolean;
    googleEmail?: string | null;
    googleConnectedAt?: Date | null;
    googleScope?: string | null;
    googleScopeNeedsUpgrade?: boolean;
    appAccesses?: {
        accessType: AppAccessTypeValue;
        app: AppValue;
    }[];
    department: {
        id: string;
        name: string;
    } | null;
};

export type CreateUserApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateUserApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteUserApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllUsersApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        users: User[];
    }
>;

export type GetUserByIdApiResponse = ApiResponseSuccess<User>;

export type UpdateUserAccessApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetUserNotificationsApiResponse = ApiResponseSuccess<
    Notification[]
>;

export type GetUserTasksForTimeManagerApiResponse = ApiResponseSuccess<Task[]>;

export type TeamDirectoryUser = {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    country: string | null;
    discordUsername: string | null;
    title: string | null;
    role: string | null;
    birthday: string | null;
    image: UserImage;
    department: {
        id: string;
        name: string;
    } | null;
};

export type GetAllTeamDirectoryUsersApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        users: TeamDirectoryUser[];
    }
>;

export type GetTeamDirectoryUserByIdApiResponse =
    ApiResponseSuccess<TeamDirectoryUser>;

export type TimeManagerAdminUser = {
    id: string;
    name: string;
};

export type GetTimeManagerAdminUsersApiResponse = ApiResponseSuccess<{
    users: TimeManagerAdminUser[];
}>;
