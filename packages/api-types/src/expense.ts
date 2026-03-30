import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { ExpenseTypeValue } from "@gloo-work-portal/types/db";

export type ExpenseFile =
    | {
          id: string;
          key: string;
          isPublic: boolean;
          url: string;
      }
    | {
          id: string | null;
          key: string | null;
          isPublic: boolean | null;
          url: null;
      };

export type ExpenseItem = {
    id: string;
    amount: string;
    description: string | null;
    includeGst: boolean;
    file: ExpenseFile;
};

export type Expense = {
    id: string;
    submittedBy: {
        id: string;
        name: string | null;
    };
    type: ExpenseTypeValue;
    totalAmount: string;
    paymentDate: string;
    projectId: string | null;
    project: {
        id: string;
        title: string;
    } | null;
    description: string | null;
    isPaid: boolean;
    paidOn: Date | null;
};

export type GetExpenseByIdApiResponse = ApiResponseSuccess<
    Expense & {
        items: ExpenseItem[];
    }
>;

export type GetAllExpensesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        expenses: Expense[];
    }
>;

export type CreateExpenseApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateExpenseApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteExpenseApiResponse = ApiResponseSuccess<{
    id: string;
}>;
