import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type ServiceUser = {
    userId: string;
    sHours: string;
    nsHours: string;
    user: {
        id: string;
        name: string;
        baseCostPerHour: number | null;
        agencyCostPerHour: number | null;
    };
    department?: {
        id: string | null;
        name: string | null;
        baseRatePerHour: number | null;
        agencyRatePerHour: number | null;
    };
};

export type Service = {
    id: string;
    name: string;
    description: string | null;
    agencyCost: string;
    baseCost: string;
    suggestedCost: string;

    createdBy: {
        id: string;
        name: string;
    };
    category: {
        id: string;
        name: string;
    };

    assignedUsers?: ServiceUser[];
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
