"use client";

import type { User } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Separator } from "@radix-ui/react-dropdown-menu";
import { IconBrandDiscord } from "@tabler/icons-react";
import {
    FileText,
    Key,
    Mail,
    MapPin,
    Phone,
    Shield,
    User as UserIcon,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { LuPencilLine } from "react-icons/lu";
import { UserAccess } from "./user-access";

const defaultImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export function UserDetails({
    user,
    canViewRates = false,
}: {
    user: User;
    canViewRates?: boolean;
}) {
    const [openAccess, setOpenAccess] = useState(false);

    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
                {/* Header Section */}
                <div className="bg-card relative w-full rounded-xl border p-8 shadow-sm">
                    <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-x-6 sm:space-y-0">
                        <Avatar className="border-border size-24 border-2">
                            <AvatarImage
                                src={user.image?.url ?? defaultImg}
                                className="object-cover"
                            />
                            <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                                {user?.name?.charAt(0)?.toUpperCase() || "U"}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 text-center sm:text-left">
                            <h1 className="text-foreground mb-2 text-2xl font-bold">
                                {user.name}
                            </h1>

                            <p className="text-muted-foreground mb-3 text-lg">
                                {user.title}
                            </p>

                            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium">
                                    <Shield size={12} />
                                    {user.type.charAt(0).toUpperCase() +
                                        user.type.slice(1)}
                                </span>

                                <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium">
                                    <UserIcon size={12} />
                                    {user.role}
                                </span>
                            </div>
                        </div>

                        {canViewRates && (
                            <div className="bg-primary/5 flex items-center gap-3 rounded-lg border px-4 py-2">
                                <div className="text-muted-foreground text-sm font-medium">
                                    Base Rate
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-primary font-medium">
                                        S$
                                    </span>
                                    <span className="text-foreground text-2xl font-bold">
                                        {user.baseCostPerHour}
                                    </span>
                                    <span className="text-muted-foreground text-sm">
                                        /hr
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Content Grid */}
                <div className="flex w-full flex-col gap-6 lg:flex-row">
                    {/* Contact Information */}
                    <div className="bg-card w-full rounded-xl border p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2">
                            <Mail className="text-primary size-5" />
                            <h2 className="text-foreground text-lg font-semibold">
                                Contact Information
                            </h2>
                        </div>

                        <div className="space-y-4">
                            <ContactItem
                                icon={<Mail size={16} />}
                                label="Email"
                                value={user.email}
                            />
                            <ContactItem
                                icon={<Phone size={16} />}
                                label="Phone"
                                value={user.phone || "N/A"}
                            />
                            <ContactItem
                                icon={<MapPin size={16} />}
                                label="Location"
                                value={user.country || "N/A"}
                            />
                            <ContactItem
                                icon={<IconBrandDiscord size={16} />}
                                label="Discord"
                                value={user.discordUsername || "N/A"}
                            />
                        </div>
                    </div>

                    {/* Professional Details */}
                    <div className="bg-card w-full rounded-xl border p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2">
                            <UserIcon className="text-primary size-5" />
                            <h2 className="text-foreground text-lg font-semibold">
                                Professional Details
                            </h2>
                        </div>

                        <div className="mb-6 grid gap-4 sm:grid-cols-2">
                            <InfoItem label="Role" value={user.role || "N/A"} />
                            <InfoItem label="Type" value={user.type} />
                            <InfoItem
                                label="Title"
                                value={user.title || "N/A"}
                            />

                            {canViewRates && (
                                <InfoItem
                                    label="Base rate"
                                    value={
                                        user.baseCostPerHour
                                            ? `S$ ${user.baseCostPerHour}/hr`
                                            : "N/A"
                                    }
                                />
                            )}

                            {canViewRates && (
                                <InfoItem
                                    label="Agency rate"
                                    value={
                                        user.agencyCostPerHour
                                            ? `S$ ${user.agencyCostPerHour}/hr`
                                            : "N/A"
                                    }
                                />
                            )}
                        </div>

                        <Separator className="my-6" />

                        <div>
                            <div className="mb-3 flex items-center gap-2">
                                <FileText className="text-primary size-4" />
                                <h3 className="text-foreground text-sm font-medium">
                                    Description
                                </h3>
                            </div>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {user.description || "N/A"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* app access */}
                <div className="bg-card flex w-full flex-col rounded-xl border p-6 shadow-sm">
                    <div className="mb-4 flex w-full items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Key className="text-primary size-5" />
                            <h2 className="text-foreground text-lg font-semibold">
                                Access Details
                            </h2>
                        </div>

                        <Button
                            onClick={() => {
                                setOpenAccess(true);
                            }}
                            className="text-primary/80 flex cursor-pointer items-center gap-2 hover:text-white"
                            variant={"ghost"}
                        >
                            <LuPencilLine className="text-xl" />
                            Edit Access
                        </Button>
                    </div>

                    {user.appAccesses?.map((appAccess, idx) => (
                        <div
                            key={idx}
                            className="bg-card flex justify-between rounded-lg p-3"
                        >
                            <InfoItem
                                label="App"
                                value={Capitalize(appAccess.app)}
                            />

                            <InfoItem
                                label="Access Type"
                                value={Capitalize(appAccess.accessType)}
                            />
                        </div>
                    ))}
                </div>
            </div>

            <UserAccess
                open={openAccess}
                defaultData={user}
                setOpen={(v) => setOpenAccess(v)}
                className="absolute"
            />
        </div>
    );
}

function ContactItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="hover:bg-accent/50 flex items-center gap-3 rounded-md p-2 transition-colors">
            <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-md">
                {icon}
            </div>
            <div className="flex-1">
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                    {label}
                </p>
                <p className="text-foreground text-sm font-medium">{value}</p>
            </div>
        </div>
    );
}

function InfoItem({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-1">
            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                {label}
            </p>
            <p className="text-foreground text-sm font-medium">{value}</p>
        </div>
    );
}
