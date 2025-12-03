import type { Lead } from "@gloo-work-portal/api-types";
import {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
    UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";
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
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Controller, useFormContext } from "react-hook-form";
import { FileUploader } from "../upload/file-uploader";
import { AdditionalLinks } from "./additional-links";
import { SelectOwner } from "./select-owner";

export function LeadForm({ defaultData }: { defaultData?: Lead }) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
    } = useFormContext();

    return (
        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
            {/* client */}
            <SelectOwner defaultData={defaultData} />

            {/* projectName */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="projectName">Project Name *</Label>
                <Input
                    id="projectName"
                    {...register("projectName")}
                    placeholder="Enter project name"
                    defaultValue={defaultData?.projectName ?? ""}
                />

                {errors.projectName && (
                    <p className="text-sm text-red-500">
                        {errors.projectName.message as string}
                    </p>
                )}
            </div>

            {/* companyName */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                    id="companyName"
                    {...register("companyName")}
                    placeholder="Enter company name"
                    defaultValue={defaultData?.companyName}
                />

                {errors.companyName && (
                    <p className="text-sm text-red-500">
                        {errors.companyName.message as string}
                    </p>
                )}
            </div>

            {/* companyUrl */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="companyUrl">Company URL</Label>
                <Input
                    id="companyUrl"
                    {...register("companyUrl")}
                    placeholder="Enter company url"
                    defaultValue={defaultData?.companyUrl ?? ""}
                />

                {errors.companyUrl && (
                    <p className="text-sm text-red-500">
                        {errors.companyUrl.message as string}
                    </p>
                )}
            </div>

            {/* contactName */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="contactName">Contact Name *</Label>
                <Input
                    id="contactName"
                    {...register("contactName")}
                    placeholder="Enter contact name"
                    defaultValue={defaultData?.contactName}
                />

                {errors.contactName && (
                    <p className="text-sm text-red-500">
                        {errors.contactName.message as string}
                    </p>
                )}
            </div>

            {/* contactEmail */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="contactEmail">Contact Email</Label>
                <Input
                    id="contactEmail"
                    {...register("contactEmail")}
                    placeholder="Enter contact email"
                    defaultValue={defaultData?.contactEmail ?? ""}
                />

                {errors.contactEmail && (
                    <p className="text-sm text-red-500">
                        {errors.contactEmail.message as string}
                    </p>
                )}
            </div>

            {/* classification */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="classification">Classification *</Label>
                <Controller
                    name="classification"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger
                                id="classification"
                                className="w-full"
                            >
                                <SelectValue placeholder="Select classification" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(LEAD_CLASSIFICATION).map(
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

                {errors.classification && (
                    <p className="text-sm text-red-500">
                        {errors.classification.message as string}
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
                                    {Object.values(LEAD_TYPE).map(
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

            {/* status */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="status">Status *</Label>
                <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={(newStatus) => {
                                const prevStatus = field.value;

                                // only set statusFrom if it actually changed
                                if (newStatus !== prevStatus) {
                                    setValue("statusFrom", prevStatus); // record previous status
                                    field.onChange(newStatus); // update status (statusTo)
                                }
                            }}
                            value={field.value}
                        >
                            <SelectTrigger id="status" className="w-full">
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {Object.values(LEAD_STATUS).map(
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

            {/* confidence */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="confidence">Confidence *</Label>
                <Controller
                    name="confidence"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={(val) => field.onChange(Number(val))}
                            value={field.value?.toString()}
                        >
                            <SelectTrigger id="confidence" className="w-full">
                                <SelectValue placeholder="Select confidence" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectGroup>
                                    {["25", "50", "75", "100"].map(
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

            {/* estimatedValue */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="estimatedValue">Estimated Revenue</Label>
                <Input
                    id="estimatedValue"
                    {...register("estimatedValue", { valueAsNumber: true })}
                    placeholder="Enter estimated value"
                    defaultValue={defaultData?.estimatedValue ?? ""}
                />

                {errors.estimatedValue && (
                    <p className="text-sm text-red-500">
                        {errors.estimatedValue.message as string}
                    </p>
                )}
            </div>

            {/* estimatedCost */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="estimatedCost">Estimated Cost</Label>
                <Input
                    id="estimatedCost"
                    {...register("estimatedCost", { valueAsNumber: true })}
                    placeholder="Enter estimated cost"
                    defaultValue={defaultData?.estimatedCost ?? ""}
                />

                {errors.estimatedCost && (
                    <p className="text-sm text-red-500">
                        {errors.estimatedCost.message as string}
                    </p>
                )}
            </div>

            {/* estimatedCloseDate */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="estimatedCloseDate">
                    Estimated Close Date *
                </Label>
                <Controller
                    control={control}
                    name="estimatedCloseDate"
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

                {errors.estimatedCloseDate && (
                    <p className="text-sm text-red-500">
                        {errors.estimatedCloseDate?.message as string}
                    </p>
                )}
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
                                type={UPLOAD_TYPES.LEAD_COST_FILE}
                                maxSizeInMB={20}
                                onUploaded={(id) => field.onChange(id)}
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
