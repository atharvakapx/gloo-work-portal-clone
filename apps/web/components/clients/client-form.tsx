import type { Client } from "@gloo-work-portal/api-types";
import { CLIENT_TYPES } from "@gloo-work-portal/constants/db";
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
import { Switch } from "@gloo-work-portal/ui/components/switch";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Controller, useFormContext } from "react-hook-form";

export function ClientForm({ defaultData }: { defaultData?: Client }) {
    const {
        register,
        formState: { errors },
        control,
    } = useFormContext();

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
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        {...register("email")}
                        type="email"
                        placeholder="Enter email address"
                        defaultValue={defaultData?.email ?? ""}
                    />

                    {errors.email && (
                        <p className="text-sm text-red-500">
                            {errors.email.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* type | isActive */}
            <div className="flex w-full gap-8">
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
                                        {Object.values(CLIENT_TYPES).map(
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

                {/* isActive */}
                <div className="mt-7 flex w-full flex-col gap-2">
                    <div className="flex items-center space-x-2">
                        <Controller
                            control={control}
                            name="isActive"
                            render={({ field }) => (
                                <Switch
                                    id="isActive"
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            )}
                        />

                        <Label htmlFor="isActive">Active</Label>
                    </div>

                    {errors.isActive && (
                        <p className="text-sm text-red-500">
                            {errors.isActive.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* phone no | website */}
            <div className="flex w-full gap-8">
                {/* phone-no */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                        {...register("phone")}
                        id="phone"
                        placeholder="+65 1156 2143"
                        type="number"
                        defaultValue={defaultData?.phone ?? ""}
                    />

                    {errors.phone && (
                        <p className="text-sm text-red-500">
                            {errors.phone.message as string}
                        </p>
                    )}
                </div>

                {/* website */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="website">Website</Label>
                    <Input
                        {...register("website")}
                        id="website"
                        placeholder=""
                        defaultValue={defaultData?.website ?? ""}
                    />

                    {errors.website && (
                        <p className="text-sm text-red-500">
                            {errors.website.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* address */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="address">Address</Label>
                <Input
                    id="address"
                    {...register("address")}
                    placeholder="address"
                    defaultValue={defaultData?.address ?? ""}
                />

                {errors.address && (
                    <p className="text-sm text-red-500">
                        {errors.address.message as string}
                    </p>
                )}
            </div>

            {/* description | notes */}
            <div className="flex w-full gap-8">
                {/* description */}
                <div className="flex w-full flex-col gap-2">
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

                {/* notes */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                        id="notes"
                        {...register("description")}
                        className="max-h-40"
                        placeholder="Notes"
                        defaultValue={defaultData?.notes ?? ""}
                    />

                    {errors.notes && (
                        <p className="text-sm text-red-500">
                            {errors.notes.message as string}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
