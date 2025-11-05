import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type ServiceCategory = {
    id: string;
    name: string;
    description: string | null;
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreateServiceCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteServiceCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateServiceCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllServiceCategoriesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        serviceCategories: ServiceCategory[];
    }
>;
