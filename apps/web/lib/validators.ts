import { type } from "arktype";

export const loginSchema = type({
    email: "string.email",
});

export type LoginSchema = typeof loginSchema.infer;
