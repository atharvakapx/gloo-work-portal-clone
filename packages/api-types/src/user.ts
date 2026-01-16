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
    image: UserImage;
    hasGoogleCalendar?: boolean;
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

export type GetUserTasksForTimeManagerApiResponse = ApiResponseSuccess<{
    scheduled: Task[];
    unscheduled: Task[];
}>;
