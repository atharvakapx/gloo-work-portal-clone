import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type Department = {
    id: string;
    name: string;
    description: string | null;
    baseRatePerHour: number | null;
    agencyRatePerHour: number | null;
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreateDepartmentApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateDepartmentApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteDepartmentApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllDepartmentsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        departments: Department[];
    }
>;

export type GetDepartmentByIdApiResponse = ApiResponseSuccess<Department>;

export type DepartmentOption = {
    id: string;
    name: string;
};

export type GetDepartmentOptionsApiResponse = ApiResponseSuccess<
    DepartmentOption[]
>;
