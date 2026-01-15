import type { Cost } from "@gloo-work-portal/api-types";
import { COST_TYPES, RENEWAL_TYPES } from "@gloo-work-portal/constants/db";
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
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { AlignLeft, CalendarClock, DollarSign } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import {
    GlassDateField,
    GlassFormSection,
    GlassSelectField,
    GlassTextareaField,
} from "../ui/glass";

export function CostForm({ defaultData }: { defaultData?: Cost }) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
        watch,
    } = useFormContext();

    const selectedType = watch("type");

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection
                title="Cost Information"
                description="Define the cost name, amount, and type"
                icon={<DollarSign className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                    {/* name */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                            id="name"
                            {...register("name")}
                            placeholder="Enter cost name"
                            defaultValue={defaultData?.name}
                        />

                        {errors.name && (
                            <p className="text-sm text-red-500">
                                {errors.name.message as string}
                            </p>
                        )}
                    </div>

                    {/* type */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="type">Type *</Label>
                        <Controller
                            name="type"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    onValueChange={field.onChange}
                                    value={field.value}
                                >
                                    <SelectTrigger id="type" className="w-full">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            {Object.values(COST_TYPES).map(
                                                (val, idx) => (
                                                    <SelectItem
                                                        key={idx}
                                                        value={val}
                                                    >
                                                        {Capitalize(val)}
                                                    </SelectItem>
                                                )
                                            )}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            )}
                        />

                        {errors.type && (
                            <p className="text-sm text-red-500">
                                {errors.type.message as string}
                            </p>
                        )}
                    </div>

                    {/* amount */}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="amount">Cost *</Label>
                        <Input
                            id="amount"
                            {...register("amount", { valueAsNumber: true })}
                            type="number"
                            placeholder="$ 20.00"
                            min={0}
                            step={0.01}
                            defaultValue={defaultData?.cost}
                        />

                        {errors.amount && (
                            <p className="text-sm text-red-500">
                                {errors.amount.message as string}
                            </p>
                        )}
                    </div>

                    {/* cost type  (isTotal)*/}
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="isTotal">Cost Type *</Label>
                        <Controller
                            name="isTotal"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    onValueChange={(val) =>
                                        field.onChange(val === "Total")
                                    }
                                    value={
                                        field.value === true
                                            ? "Total"
                                            : "Per Member"
                                    }
                                >
                                    <SelectTrigger
                                        id="isTotal"
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Select cost type" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            {["Total", "Per Member"].map(
                                                (val, idx) => (
                                                    <SelectItem
                                                        key={idx}
                                                        value={val}
                                                    >
                                                        {Capitalize(val)}
                                                    </SelectItem>
                                                )
                                            )}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            )}
                        />

                        {errors.isTotal && (
                            <p className="text-sm text-red-500">
                                {errors.isTotal.message as string}
                            </p>
                        )}
                    </div>
                </div>
            </GlassFormSection>

            {/* renewal type | date - show for subscription and fixed types */}

            <GlassFormSection
                title="Renewal Details"
                description={
                    selectedType === COST_TYPES.SUBSCRIPTION
                        ? "Specify how and when this cost renews"
                        : "Optionally specify renewal details for this cost"
                }
                icon={<CalendarClock className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-8">
                    {/* renewal type */}
                    <GlassSelectField
                        name="renewalType"
                        label="Renewal Type"
                        required={selectedType === COST_TYPES.SUBSCRIPTION}
                        placeholder="Select a type"
                        control={control}
                        error={errors.renewalType?.message as string}
                        options={Object.values(RENEWAL_TYPES).map((type) => ({
                            value: type,
                            label: Capitalize(type),
                        }))}
                    />

                    {/* date */}
                    <GlassDateField
                        name="renewalDate"
                        label="Renewal Date"
                        required={selectedType === COST_TYPES.SUBSCRIPTION}
                        control={control}
                        error={errors.renewalDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("renewalDate", iso);
                        }}
                        defaultValue={
                            defaultData?.renewalDate
                                ? new Date(defaultData.renewalDate)
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>

            {/* description */}
            <GlassFormSection
                title="Description"
                description="Provide additional context for this cost"
                icon={<AlignLeft className="size-5" />}
            >
                <GlassTextareaField
                    name="description"
                    label="Description"
                    className="max-h-40"
                    placeholder="Add a short description about the cost"
                    defaultValue={defaultData?.description ?? ""}
                    register={register}
                    error={errors.description?.message as string}
                />
            </GlassFormSection>
        </div>
    );
}
