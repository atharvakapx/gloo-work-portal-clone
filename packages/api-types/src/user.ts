import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { UserTypeValue } from "@gloo-work-portal/types/db";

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
    costPerHour: number | null;
    country: string | null;
    description: string | null;
    discordUsername: string | null;
    email: string;
    emailVerified: boolean;
    phone: string | null;
    name: string;
    title: string | null;
    image: UserImage;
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
