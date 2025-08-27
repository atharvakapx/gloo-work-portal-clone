import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    PasswordAccessTypeValue,
    PasswordCategoryValue,
} from "@gloo-work-portal/types/db";

type user = {
    id: string;
    name: string;
};

export type Password = {
    id: string;
    category: PasswordCategoryValue;
    accessType: PasswordAccessTypeValue;
    name: string;
    password: string;
    twoFactor?: string | null;
    additionalNote?: string | null;
    twoFactorDetails?: string | null;
    url: string;
    username: string;
    createdBy: {
        id: string;
        name: string;
    };
    sharedWithUsers?: user[] | null;
};

export type CreatePasswordApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdatePasswordApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeletePasswordApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetDecryptedPasswordApiResponse = ApiResponseSuccess<{
    password: string;
}>;

export type GetAllPasswordsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        passwords: Password[];
    }
>;

export type GetPasswordByIdApiResponse = ApiResponseSuccess<Password>;
