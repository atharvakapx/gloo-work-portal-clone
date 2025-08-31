"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { FormProvider, useForm } from "react-hook-form";
import { QuotationForm } from "./quotation-form";

export function QuotationGenerator() {
    const methods = useForm();

    return (
        <div className="max-h-full w-full flex-1 overflow-auto p-6 sm:p-10">
            <FormProvider {...methods}>
                <form
                    // onSubmit={methods.handleSubmit()}
                    className="mx-auto flex h-full w-full max-w-5xl flex-col gap-6 rounded-2xl p-8 shadow-2xl"
                >
                    <QuotationForm />

                    {/* button */}
                    <Button
                        type="submit"
                        className="mt-4 w-full"
                        size="lg"
                        // isLoading={isPending}
                    >
                        Generate Quotation
                    </Button>
                </form>
            </FormProvider>
        </div>
    );
}
