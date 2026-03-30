import type { Campaign } from "@gloo-work-portal/api-types";
import {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
    POOF_PROFIT_TYPES,
    UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";
import type { PoofProfitTypeValue } from "@gloo-work-portal/types/db";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import {
    getDateDifference,
    toUTCDateOnlyISOString,
} from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { useMemo } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { SelectClient } from "../shared/select-client";
import { SelectProject } from "../shared/select-project";
import { FileUploader } from "../upload/file-uploader";
import { AdditionalLinks } from "./additional-links";

export function CampaignForm({ defaultData }: { defaultData?: Campaign }) {
    const {
        register,
        formState: { errors },
        control,
    } = useFormContext();

    const clientId = useWatch({ control, name: "clientId" });
    const startDate = useWatch({ control, name: "startDate" });
    const endDate = useWatch({ control, name: "endDate" });

    const billedAmount = useWatch({ control, name: "billedAmount" });
    const poofProfitType = useWatch({
        control,
        name: "poofProfitType",
    }) as PoofProfitTypeValue;
    const poofProfitAmount = useWatch({ control, name: "poofProfitAmount" });
    const spentAmount = useWatch({ control, name: "spentAmount" });

    const totalDays = useMemo(() => {
        if (startDate && endDate) {
            return (
                getDateDifference(new Date(endDate), new Date(startDate)) + 1
            );
        }
        return null;
    }, [startDate, endDate]);

    const actualPoofProfit = useMemo(() => {
        const billed = Number(billedAmount) || 0;
        const amount = Number(poofProfitAmount) || 0;
        if (!poofProfitType || isNaN(amount) || isNaN(billed)) return 0;

        if (poofProfitType === POOF_PROFIT_TYPES.PERCENTAGE) {
            return (billed * amount) / 100;
        }
        return amount;
    }, [poofProfitType, poofProfitAmount, billedAmount]);

    const actualCost = useMemo(() => {
        const billed = Number(billedAmount) || 0;
        return billed - actualPoofProfit;
    }, [billedAmount, actualPoofProfit]);

    const owedAmount = useMemo(() => {
        const spent = Number(spentAmount) || 0;
        return actualCost - spent;
    }, [actualCost, spentAmount]);

    return (
        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
            {/* select client */}
            <SelectClient defaultData={defaultData?.client} />

            {/* select project */}
            <SelectProject
                defaultData={defaultData?.project}
                clientId={clientId ?? ""}
            />

            {/* start date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Controller
                    control={control}
                    name="startDate"
                    render={({ field }) => (
                        <DatePicker
                            selected={
                                field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                                const iso = date
                                    ? toUTCDateOnlyISOString(date)
                                    : "";
                                field.onChange(iso);
                            }}
                        />
                    )}
                />

                {errors.startDate && (
                    <p className="text-sm text-red-500">
                        {errors.startDate?.message as string}
                    </p>
                )}
            </div>

            {/* end date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="endDate">End Date</Label>
                <Controller
                    control={control}
                    name="endDate"
                    render={({ field }) => (
                        <DatePicker
                            selected={
                                field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                                const iso = date
                                    ? toUTCDateOnlyISOString(date)
                                    : "";
                                field.onChange(iso);
                            }}
                        />
                    )}
                />

                {errors.endDate && (
                    <p className="text-sm text-red-500">
                        {errors.endDate?.message as string}
                    </p>
                )}
            </div>

            {/* Show total days  */}
            {totalDays !== null && (
                <div className="bg-card col-span-2 flex items-center gap-4 rounded-lg p-4 shadow-sm">
                    <div className="text-muted-foreground text-xs">
                        Total Days
                    </div>

                    <div className="text-foreground text-lg font-medium">
                        {totalDays}
                    </div>
                </div>
            )}

            {/* billedAmount */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="contactName">Billed Amount</Label>
                <Input
                    id="billedAmount"
                    {...register("billedAmount", { valueAsNumber: true })}
                    placeholder="$ 0.00"
                    defaultValue={defaultData?.billedAmount ?? ""}
                />

                {errors.billedAmount && (
                    <p className="text-sm text-red-500">
                        {errors.billedAmount.message as string}
                    </p>
                )}
            </div>

            {/* billingStatus */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="billingStatus">Billing Status</Label>
                <Controller
                    name="billingStatus"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger
                                id="billingStatus"
                                className="w-full"
                            >
                                <SelectValue placeholder="Select billing status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(BILLING_STATUS).map(
                                        (val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        )
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )}
                />

                {errors.billingStatus && (
                    <p className="text-sm text-red-500">
                        {errors.billingStatus.message as string}
                    </p>
                )}
            </div>

            {/* poofProfitType */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="poofProfitType">Poof Profit Type</Label>
                <Controller
                    name="poofProfitType"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger
                                id="poofProfitType"
                                className="w-full"
                            >
                                <SelectValue placeholder="Select profit type" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(POOF_PROFIT_TYPES).map(
                                        (val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        )
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )}
                />

                {errors.status && (
                    <p className="text-sm text-red-500">
                        {errors.status.message as string}
                    </p>
                )}
            </div>

            {/* poof amount */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="poofProfitAmount">Poof Amount</Label>
                <Input
                    id="poofProfitAmount"
                    {...register("poofProfitAmount", { valueAsNumber: true })}
                    placeholder="00"
                    type="number"
                />

                {errors.poofProfitAmount && (
                    <p className="text-sm text-red-500">
                        {errors.poofProfitAmount.message as string}
                    </p>
                )}
            </div>

            {/* Show computed poof profit and cost */}
            {poofProfitType && !isNaN(actualPoofProfit) && (
                <div className="col-span-2 mt-4 grid w-full grid-cols-2 gap-4">
                    {/* POOF Target */}
                    <div className="bg-muted/50 col-span-1 flex flex-col justify-between rounded-lg p-6 shadow-md">
                        <div className="text-muted-foreground mb-1 text-sm">
                            POOF Target
                        </div>
                        <div className="text-primary text-2xl font-semibold">
                            ${actualPoofProfit.toFixed(2)}
                        </div>
                    </div>

                    {/* Cost */}
                    <div className="bg-muted/50 col-span-1 flex flex-col justify-between rounded-lg p-6 shadow-md">
                        <div className="text-muted-foreground mb-1 text-sm">
                            Cost
                        </div>
                        <div className="text-primary text-2xl font-semibold">
                            ${actualCost.toFixed(2)}
                        </div>
                    </div>
                </div>
            )}

            {/* status */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="status">Status</Label>
                <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger id="status" className="w-full">
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(CAMPAIGN_STATUS).map(
                                        (val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        )
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )}
                />

                {errors.status && (
                    <p className="text-sm text-red-500">
                        {errors.status.message as string}
                    </p>
                )}
            </div>

            {/* spentAmount */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="spentAmount">Spent Amount</Label>
                <Input
                    id="spentAmount"
                    {...register("spentAmount", { valueAsNumber: true })}
                    placeholder="$ 0.00"
                    type="number"
                />

                {errors.spentAmount && (
                    <p className="text-sm text-red-500">
                        {errors.spentAmount.message as string}
                    </p>
                )}
            </div>

            {/* Show owed amount*/}
            <div className="bg-muted/50 col-span-2 flex flex-col justify-between rounded-lg p-6 shadow-md">
                <div className="text-muted-foreground mb-1 text-sm">
                    Owed Amount
                </div>
                <div className="text-primary text-2xl font-semibold">
                    ${owedAmount.toFixed(2)}
                </div>
            </div>

            {/* fileId */}
            <div className="col-span-2 flex flex-col gap-2">
                <Label>Attachment</Label>
                <Controller
                    control={control}
                    name={"fileId"}
                    render={({ field }) => {
                        return (
                            <FileUploader
                                type={UPLOAD_TYPES.CAMPAIGN_FILE}
                                maxSizeInMB={20}
                                onUploaded={(id) => field.onChange(id)}
                                defaultValue={defaultData?.file?.url ?? ""}
                            />
                        );
                    }}
                />

                {errors.fileId && (
                    <p className="text-sm text-red-500">
                        {errors.fileId.message as string}
                    </p>
                )}
            </div>

            <div className="col-span-2 w-full">
                <AdditionalLinks />
            </div>
        </div>
    );
}
