import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { ClientTypeValue } from "@gloo-work-portal/types/db";

export type SearchClientResult = {
    id: string;
    name: string | null;
};

export type ClientContact = {
    clientId: string;
    name: string;
    email: string | null;
    isPrimary: boolean;
};

export type Client = {
    id: string;
    organizationName: string | null;
    type: ClientTypeValue;
    phone: string | null;
    description: string | null;
    address: string | null;
    isActive: boolean;
    notes: string | null;
    website: string | null;
    additionalLinks: { description: string; link: string }[] | null;

    clientContacts?: ClientContact[] | null;

    createdBy: {
        id: string;
        name: string | null;
    };
};

export type CreateClientApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateClientApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteClientApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllClientsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        clients: Client[];
    }
>;
export type GetClientByIdApiResponse = ApiResponseSuccess<Client>;

export type GetSearchClientsApiResponse = ApiResponseSuccess<
    SearchClientResult[]
>;
