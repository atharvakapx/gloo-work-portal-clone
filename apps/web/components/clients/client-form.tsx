import {
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
    GlassTextareaField,
} from "@/components/ui/glass";
import type { Client } from "@gloo-work-portal/api-types";
import { CLIENT_TYPES } from "@gloo-work-portal/constants/db";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Switch } from "@gloo-work-portal/ui/components/switch";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { FileText, MapPin, Phone, Settings } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { AdditionalLinks } from "./additional-links";
import { ClientContacts } from "./client-contacts";

export function ClientForm({ defaultData }: { defaultData?: Client }) {
    const {
        register,
        formState: { errors },
        control,
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            {/* client details */}
            <GlassFormSection
                title="Client Details"
                description="Configure client type and status"
                icon={<Settings className="size-5" />}
            >
                <div className="flex w-full flex-col gap-6">
                    <GlassInputField
                        name="organizationName"
                        label="Organization Name"
                        placeholder="Enter organization name"
                        defaultValue={defaultData?.organizationName ?? ""}
                        register={register}
                        required
                        error={errors.organizationName?.message as string}
                    />

                    <div className="grid grid-cols-2 gap-6">
                        <GlassSelectField
                            name="type"
                            label="Type"
                            required
                            placeholder="Select a type"
                            control={control}
                            error={errors.type?.message as string}
                            options={Object.values(CLIENT_TYPES).map(
                                (type) => ({
                                    value: type,
                                    label: Capitalize(type),
                                })
                            )}
                        />

                        <div className="flex w-full flex-col gap-3">
                            <Label className="text-card-foreground font-semibold">
                                Status
                            </Label>
                            <div className="bg-card/30 border-border/40 hover:bg-card/50 flex items-center justify-between rounded-lg border p-4 transition-colors">
                                <Label
                                    htmlFor="isActive"
                                    className="text-sm font-medium"
                                >
                                    Active Client
                                </Label>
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
                            </div>
                            {errors.isActive && (
                                <p className="text-sm text-red-500">
                                    {errors.isActive.message as string}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* contacts information */}
            <ClientContacts />

            {/* contact details */}
            <GlassFormSection
                title="Contact Details"
                description="Phone and website information"
                icon={<Phone className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        name="phone"
                        label="Phone"
                        type="tel"
                        placeholder="+65 1156 2143"
                        defaultValue={defaultData?.phone ?? ""}
                        register={register}
                        error={errors.phone?.message as string}
                    />

                    <GlassInputField
                        name="website"
                        label="Website"
                        placeholder="https://example.com"
                        defaultValue={defaultData?.website ?? ""}
                        register={register}
                        error={errors.website?.message as string}
                    />
                </div>
            </GlassFormSection>

            {/* location */}
            <GlassFormSection
                title="Location"
                icon={<MapPin className="size-5" />}
            >
                <GlassInputField
                    name="address"
                    label="Address"
                    placeholder="Enter business address"
                    defaultValue={defaultData?.address ?? ""}
                    register={register}
                    error={errors.address?.message as string}
                />
            </GlassFormSection>

            {/* additional information */}
            <GlassFormSection
                title="Additional Information"
                icon={<FileText className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassTextareaField
                        name="description"
                        label="Description"
                        className="max-h-40"
                        placeholder="Add a short description about the client"
                        defaultValue={defaultData?.description ?? ""}
                        register={register}
                        error={errors.description?.message as string}
                    />

                    <GlassTextareaField
                        name="notes"
                        label="Notes"
                        className="max-h-40"
                        placeholder="Internal notes about the client"
                        defaultValue={defaultData?.notes ?? ""}
                        register={register}
                        error={errors.notes?.message as string}
                    />
                </div>
            </GlassFormSection>

            {/* additional links */}
            <AdditionalLinks />
        </div>
    );
}
