import type { Session, User } from "better-auth";

export type ApiResponseError = {
    success: false;
    message: string;
    result: null | unknown;
};

export type ApiResponseSuccess<T> = {
    success: true;
    message: string;
    result: T;
};

export type ApiResponse<T> = ApiResponseError | ApiResponseSuccess<T>;

export type HonoVariables = {
    user: User | null;
    session: Session | null;
};
