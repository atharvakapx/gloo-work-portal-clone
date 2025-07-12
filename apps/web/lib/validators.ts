import { type } from "arktype";

// **************** LOGIN SCHEMA ***********************
export const loginSchema = type({
    email: "string.email",
});

export type LoginSchema = typeof loginSchema.infer;

// **************** EXPENSE SCHEMA ***********************

export const expenseSchema = type({
    submittedBy: "string",
    type: "'staff'|'project'|'misc'",
    paymentDate: "Date",
    includeGST: "boolean",
    description: "string?",
    projectId: "string?",
    fileId: "string",
    items: [
        {
            description: "string",
            price: "number",
        },
    ],
});

export type ExpenseSchema = typeof expenseSchema.infer;
