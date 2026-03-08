import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    CostTypeValue,
    RenewalTypeValue,
} from "@gloo-work-portal/types/db";

export type Cost = {
    id: string;
    cost: string;
    name: string;
    description?: string | null;
    type: CostTypeValue;
    renewalDate: string | null;
    usersCount: number | null;
    totalCost: string | null;
    renewalType: RenewalTypeValue | null;
    isTotal: boolean;
    endDate: string | null;
    isOngoing: boolean;
    createdBy: { name: string; id: string };
};

export type CreateCostApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateCostApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteCostApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllCostsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        costs: Cost[];
    }
>;

export type GetCostByIdApiResponse = ApiResponseSuccess<Cost>;
