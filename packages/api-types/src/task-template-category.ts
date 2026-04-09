import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type TaskTemplateCategory = {
    id: string;
    name: string;
    description: string | null;
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreateTaskTemplateCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTaskTemplateCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTaskTemplateCategoryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllTaskTemplateCategoriesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        taskTemplateCategories: TaskTemplateCategory[];
    }
>;

export type SearchTaskTemplateCategoryResult = {
    id: string;
    name: string;
};

export type GetSearchTaskTemplateCategoriesApiResponse = ApiResponseSuccess<
    SearchTaskTemplateCategoryResult[]
>;
