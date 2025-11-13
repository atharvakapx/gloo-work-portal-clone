import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type PasswordCategory = {
    name: string;
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreatePasswordCategoryApiResponse = ApiResponseSuccess<{
    name: string;
}>;

export type GetAllPasswordCategoriesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        passwordCategories: PasswordCategory[];
    }
>;

export type DeletePasswordCategoryApiResponse = ApiResponseSuccess<{
    name: string;
}>;
