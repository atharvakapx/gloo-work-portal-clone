import type { Password } from "@gloo-work-portal/api-types";
import {
    AUTHENTICATION_METHODS,
    PASSWORD_ACCESS_TYPES,
    PASSWORD_CATEGORIES,
} from "@gloo-work-portal/constants/db";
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
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@gloo-work-portal/ui/components/tooltip";
import { generatePassword } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Eye, EyeOff, RefreshCcw } from "lucide-react";
import { useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { SelectUsers } from "./select-users";

export function PasswordForm({
    defaultData,
}: {
    defaultData?: Password & { decryptedPassword: string };
}) {
    const [showPassword, setShowPassword] = useState(false);
    const {
        register,
        formState: { errors },
        control,
        setValue,
        watch,
    } = useFormContext();

    const accessType = watch("accessType", defaultData?.accessType);

    const handleGeneratePassword = () => {
        const newPassword = generatePassword();
        setValue("password", newPassword);
        setShowPassword(true);
    };

    return (
        <div className="flex w-full flex-col gap-6">
            {/* name */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                    id="name"
                    {...register("name")}
                    placeholder="eg: Slack"
                    defaultValue={defaultData?.name ?? ""}
                />

                {errors.name && (
                    <p className="text-sm text-red-500">
                        {errors.name.message as string}
                    </p>
                )}
            </div>

            {/* category | access type */}
            <div className="flex gap-8">
                {/* category */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="category">Category</Label>
                    <Controller
                        name="category"
                        control={control}
                        defaultValue={defaultData?.category}
                        render={({ field }) => (
                            <Select
                                onValueChange={field.onChange}
                                value={field.value}
                            >
                                <SelectTrigger id="category" className="w-full">
                                    <SelectValue placeholder="Select a category" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectGroup>
                                        {Object.values(PASSWORD_CATEGORIES).map(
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

                    {errors.category && (
                        <p className="text-sm text-red-500">
                            {errors.category.message as string}
                        </p>
                    )}
                </div>

                {/* access type */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="accessType">Access Type</Label>
                    <Controller
                        name="accessType"
                        control={control}
                        defaultValue={defaultData?.accessType}
                        render={({ field }) => (
                            <Select
                                onValueChange={field.onChange}
                                value={field.value}
                            >
                                <SelectTrigger
                                    id="accessType"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select access type" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectGroup>
                                        {Object.values(
                                            PASSWORD_ACCESS_TYPES
                                        ).map((val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />

                    {errors.accessType && (
                        <p className="text-sm text-red-500">
                            {errors.accessType.message as string}
                        </p>
                    )}
                </div>
            </div>

            {accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS && (
                <SelectUsers defaultData={defaultData} />
            )}

            {/* url */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="url">URL</Label>
                <Input
                    id="url"
                    placeholder="eg: https://slack.com"
                    {...register("url")}
                    defaultValue={defaultData?.url}
                />

                {errors.url && (
                    <p className="text-sm text-red-500">
                        {errors.url.message as string}
                    </p>
                )}
            </div>

            {/* username | password */}
            <div className="flex gap-8">
                {/* username */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                        {...register("username")}
                        id="username"
                        placeholder="admin@xyz"
                        defaultValue={defaultData?.username}
                    />

                    {errors.username && (
                        <p className="text-sm text-red-500">
                            {errors.username.message as string}
                        </p>
                    )}
                </div>

                {/* password */}
                <div className="relative flex w-full flex-col gap-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        {...register("password")}
                        id="password"
                        type={showPassword ? "text" : "password"}
                        className="w-full pr-20"
                        defaultValue={defaultData?.decryptedPassword}
                    />

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                onClick={handleGeneratePassword}
                                className="absolute bottom-2 right-10 cursor-pointer text-gray-500"
                                title="Generate Password"
                            >
                                <RefreshCcw size={18} />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Generate Password</p>
                        </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute bottom-2 right-2 cursor-pointer text-gray-500"
                            >
                                {showPassword ? (
                                    <EyeOff size={20} />
                                ) : (
                                    <Eye size={20} />
                                )}
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>
                                {showPassword
                                    ? "Hide Password"
                                    : "Show Password"}
                            </p>
                        </TooltipContent>
                    </Tooltip>
                    {errors.password && (
                        <p className="text-sm text-red-500">
                            {errors.password.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* 2fa details */}
            <div className="flex gap-8">
                {/* auth method */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="twoFactor">2FA Requirement</Label>
                    <Controller
                        name="twoFactor"
                        control={control}
                        defaultValue={defaultData?.twoFactor}
                        render={({ field }) => (
                            <Select
                                onValueChange={field.onChange}
                                value={field.value}
                            >
                                <SelectTrigger
                                    id="twoFactor"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select a type" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectGroup>
                                        {Object.values(
                                            AUTHENTICATION_METHODS
                                        ).map((val, idx) => (
                                            <SelectItem key={idx} value={val}>
                                                {Capitalize(val)}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />

                    {errors.twoFactor && (
                        <p className="text-sm text-red-500">
                            {errors.twoFactor.message as string}
                        </p>
                    )}
                </div>

                {/* details */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="twoFactorDetails">2FA Details</Label>
                    <Input
                        id="twoFactorDetails"
                        {...register("twoFactorDetails")}
                        placeholder="eg: Use phone for 2FA"
                        defaultValue={defaultData?.twoFactorDetails ?? ""}
                    />

                    {errors.twoFactorDetails && (
                        <p className="text-sm text-red-500">
                            {errors.twoFactorDetails.message as string}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <Label htmlFor="additionalNote">Additional Note</Label>
                <Textarea
                    id="additionalNote"
                    placeholder="Add any extra information here..."
                    {...register("additionalNote")}
                    defaultValue={defaultData?.additionalNote ?? ""}
                />

                {errors.additionalNote && (
                    <p className="text-sm text-red-500">
                        {errors.additionalNote?.message as string}
                    </p>
                )}
            </div>
        </div>
    );
}
