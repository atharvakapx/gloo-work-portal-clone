import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type Service = {
    id: string;
    name: string;
    description: string | null;
    agencyCost: string | null;
    baseCost: string | null;
    sHours: string;
    nsHours: string;

    assignedTo: {
        id: string;
        name: string;
    };
    createdBy: {
        id: string;
        name: string;
    };
    category: {
        id: string;
        name: string;
    };
};

export type CreateServiceApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteServiceApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateServiceApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetServiceByIdApiResponse = ApiResponseSuccess<Service>;

export type GetAllServicesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        services: Service[];
    }
>;
