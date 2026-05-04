import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type Announcement = {
    id: string;
    title: string;
    content: string;
    createdBy: { id: string; name: string | null };
    createdAt: string;
    updatedAt: string | null;
};

export type AnnouncementAckStatus = "acked" | "unread";

export type AnnouncementListItem = Announcement & {
    myAckStatus: AnnouncementAckStatus;
    ackedAt: string | null;
};

export type AnnouncementAcknowledger = {
    user: { id: string; name: string | null; email: string };
    ackedAt: string | null;
};

export type AnnouncementWithAcknowledgements = Announcement & {
    myAckStatus: AnnouncementAckStatus;
    ackedAt: string | null;
    acknowledgements?: {
        acked: AnnouncementAcknowledger[];
        pending: AnnouncementAcknowledger[];
        totalActive: number;
    };
};

export type GetAnnouncementsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        items: AnnouncementListItem[];
    }
>;

export type GetUnreadAnnouncementsApiResponse = ApiResponseSuccess<{
    items: Announcement[];
}>;

export type GetAnnouncementByIdApiResponse =
    ApiResponseSuccess<AnnouncementWithAcknowledgements>;

export type CreateAnnouncementApiResponse = ApiResponseSuccess<{ id: string }>;

export type UpdateAnnouncementApiResponse = ApiResponseSuccess<{ id: string }>;

export type DeleteAnnouncementApiResponse = ApiResponseSuccess<{ id: string }>;

export type AcknowledgeAnnouncementApiResponse = ApiResponseSuccess<{
    ackedAt: string;
}>;
