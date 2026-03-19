import { FileUploader } from "@/components/upload/file-uploader";
import { getPhonePrefix } from "@/lib/getPhonePrefix";
import type { User } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import { BirthdayDatePicker } from "@gloo-work-portal/ui/components/birthday-date-picker";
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
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { format, parse } from "date-fns";
import { useEffect } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { SelectUsers } from "@/components/shared/select-users";
import { CountrySelector } from "./country-selector";
import { SelectDepartment } from "./select-department";

export function UserForm({ defaultData }: { defaultData?: User }) {
    const {
        register,
        formState: { errors },
        control,
        watch,
        setValue,
        getValues,
    } = useFormContext();

    const countryCode = watch("countryCode");
    const phonePrefix = getPhonePrefix(countryCode);

    // Whenever the country changes, update the phone field if it's empty or missing prefix
    useEffect(() => {
        const currentPhone = getValues("phone") || "";
        const hasPrefix = currentPhone.startsWith(phonePrefix);
        if (phonePrefix && !hasPrefix) {
            setValue("phone", `${phonePrefix} `);
        }
    }, [countryCode, phonePrefix]); // eslint-disable-line

    return (
        <div className="flex w-full flex-col gap-6">
            {/* name | email */}
            <div className="flex w-full gap-8">
                {/* name */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                        id="name"
                        {...register("name")}
                        placeholder="Enter user name"
                        defaultValue={defaultData?.name}
                    />

                    {errors.name && (
                        <p className="text-sm text-red-500">
                            {errors.name.message as string}
                        </p>
                    )}
                </div>

                {/* email */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                        id="email"
                        {...register("email")}
                        type="email"
                        placeholder="Enter email address"
                        defaultValue={defaultData?.email}
                    />

                    {errors.email && (
                        <p className="text-sm text-red-500">
                            {errors.email.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* type | role | country */}
            <div className="grid w-full grid-cols-3 gap-8">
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
                                    <SelectValue placeholder="Select a type" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectGroup>
                                        {Object.values(USER_TYPES).map(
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

                {/* role */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="role">Role</Label>
                    <Input
                        id="role"
                        {...register("role")}
                        placeholder="eg: Team Lead"
                        defaultValue={defaultData?.role ?? ""}
                    />

                    {errors.role && (
                        <p className="text-sm text-red-500">
                            {errors.role.message as string}
                        </p>
                    )}
                </div>

                {/* country */}
                <CountrySelector
                    defaultValue={defaultData?.country ?? undefined}
                />
            </div>

            {/* phone no | discord user name  | department */}
            <div className="flex w-full gap-8">
                {/* phone-no */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="phone">Phone</Label>

                    <Input
                        {...register("phone")}
                        id="phone"
                        placeholder={`${phonePrefix} 1156 2143`}
                        type="tel"
                        defaultValue={defaultData?.phone ?? ""}
                    />

                    {errors.phone && (
                        <p className="text-sm text-red-500">
                            {errors.phone.message as string}
                        </p>
                    )}
                </div>

                {/* discord-username */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="discordUsername">Discord username</Label>
                    <Input
                        {...register("discordUsername")}
                        id="discordUsername"
                        placeholder="xyz"
                        defaultValue={defaultData?.discordUsername ?? ""}
                    />

                    {errors.discordUsername && (
                        <p className="text-sm text-red-500">
                            {errors.discordUsername.message as string}
                        </p>
                    )}
                </div>

                <SelectDepartment
                    defaultData={defaultData?.department ?? undefined}
                />
            </div>

            {/* title | costs per hour */}
            <div className="flex w-full gap-8">
                {/* title */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                        id="title"
                        {...register("title")}
                        placeholder="eg: Full Stack Developer"
                        defaultValue={defaultData?.title ?? ""}
                    />

                    {errors.title && (
                        <p className="text-sm text-red-500">
                            {errors.title.message as string}
                        </p>
                    )}
                </div>

                {/* base cost per hour */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="baseCostPerHour">Base cost per hour</Label>
                    <Input
                        id="baseCostPerHour"
                        {...register("baseCostPerHour", {
                            valueAsNumber: true,
                        })}
                        type="number"
                        placeholder="$ 40"
                        min={0}
                        defaultValue={defaultData?.baseCostPerHour ?? 0}
                    />

                    {errors.baseCostPerHour && (
                        <p className="text-sm text-red-500">
                            {errors.baseCostPerHour.message as string}
                        </p>
                    )}
                </div>

                {/* agency  cost per hour */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="agencyCostPerHour">
                        Agency cost per hour
                    </Label>
                    <Input
                        id="agencyCostPerHour"
                        {...register("agencyCostPerHour", {
                            valueAsNumber: true,
                        })}
                        type="number"
                        placeholder="$ 40"
                        min={0}
                        defaultValue={defaultData?.agencyCostPerHour ?? 0}
                    />

                    {errors.agencyCostPerHour && (
                        <p className="text-sm text-red-500">
                            {errors.agencyCostPerHour.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* description */}
            <div className="flex flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    {...register("description")}
                    className="max-h-40"
                    placeholder="Add a short bio or role description"
                    defaultValue={defaultData?.description ?? ""}
                />

                {errors.description && (
                    <p className="text-sm text-red-500">
                        {errors.description.message as string}
                    </p>
                )}
            </div>

            {/* birthday | start date | available hours */}
            <div className="grid w-full grid-cols-3 gap-8">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="birthday">Birthday</Label>
                    <Controller
                        control={control}
                        name="birthday"
                        render={({ field }) => {
                            const dateStr =
                                field.value || defaultData?.birthday;
                            const selectedDate = dateStr
                                ? parse(dateStr, "yyyy-MM-dd", new Date())
                                : undefined;

                            return (
                                <BirthdayDatePicker
                                    selected={selectedDate}
                                    onSelect={(date) =>
                                        field.onChange(
                                            date
                                                ? format(date, "yyyy-MM-dd")
                                                : null
                                        )
                                    }
                                />
                            );
                        }}
                    />
                    {errors.birthday && (
                        <p className="text-sm text-red-500">
                            {errors.birthday.message as string}
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Controller
                        control={control}
                        name="startDate"
                        render={({ field }) => {
                            const dateStr =
                                field.value || defaultData?.startDate;
                            const selectedDate = dateStr
                                ? parse(dateStr, "yyyy-MM-dd", new Date())
                                : undefined;

                            return (
                                <BirthdayDatePicker
                                    selected={selectedDate}
                                    onSelect={(date) =>
                                        field.onChange(
                                            date
                                                ? format(date, "yyyy-MM-dd")
                                                : null
                                        )
                                    }
                                    placeholder="Select date"
                                    startYear={2021}
                                    defaultYear={new Date().getFullYear()}
                                />
                            );
                        }}
                    />
                    {errors.startDate && (
                        <p className="text-sm text-red-500">
                            {errors.startDate.message as string}
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="availableHoursPerMonth">
                        Available Hours/Month
                    </Label>
                    <Input
                        id="availableHoursPerMonth"
                        {...register("availableHoursPerMonth", {
                            valueAsNumber: true,
                        })}
                        type="number"
                        placeholder="115"
                        min={1}
                        max={744}
                        defaultValue={
                            defaultData?.availableHoursPerMonth ?? 115
                        }
                    />
                    {errors.availableHoursPerMonth && (
                        <p className="text-sm text-red-500">
                            {errors.availableHoursPerMonth.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* managers */}
            <div className="flex flex-col gap-2">
                <Label>Managers</Label>
                <Controller
                    control={control}
                    name="managerIds"
                    render={({ field }) => (
                        <SelectUsers
                            onValueChange={field.onChange}
                            defaultValue={
                                defaultData?.managers?.map((m) => m.id) ?? []
                            }
                        />
                    )}
                />
                {errors.managerIds && (
                    <p className="text-sm text-red-500">
                        {errors.managerIds.message as string}
                    </p>
                )}
            </div>

            {/* profile image */}
            <div className="flex flex-col gap-2">
                <Label htmlFor="imageId">Profile Image</Label>
                <Controller
                    control={control}
                    name={"imageId"}
                    render={({ field }) => {
                        return (
                            <FileUploader
                                type={UPLOAD_TYPES.USER_PROFILE}
                                maxSizeInMB={5}
                                onUploaded={(id) => field.onChange(id)}
                                defaultValue={defaultData?.image?.url ?? ""}
                            />
                        );
                    }}
                />

                {errors.imageId && (
                    <p className="text-sm text-red-500">
                        {errors.imageId.message as string}
                    </p>
                )}
            </div>
        </div>
    );
}
