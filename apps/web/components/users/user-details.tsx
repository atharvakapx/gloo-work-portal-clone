"use client";

import type { User } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { IconBrandDiscord } from "@tabler/icons-react";
import { format, parse } from "date-fns";
import {
    Cake,
    Calendar,
    Clock,
    FileText,
    Key,
    Mail,
    MapPin,
    Phone,
    Shield,
    User as UserIcon,
    Users as UsersIcon,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { LuPencilLine } from "react-icons/lu";
import { UserAccess } from "./user-access";
import { UserLeaveSettings } from "./user-leave-settings";

const defaultImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export function UserDetails({
    user,
    canViewRates = false,
    canManageLeave = false,
    canManageAccess = false,
}: {
    user: User;
    canViewRates?: boolean;
    canManageLeave?: boolean;
    canManageAccess?: boolean;
}) {
    const [openAccess, setOpenAccess] = useState(false);

    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
                <Button asChild variant="ghost">
                    <Link href="/dashboard/users">
                        <FaArrowLeftLong className="h-4 w-4" />
                        Back
                    </Link>
                </Button>

                {/* Header Section */}
                <div className="bg-card/50 border-border/50 relative w-full rounded-2xl border p-8 shadow-lg backdrop-blur-sm">
                    <div className="from-primary/10 to-primary/5 border-border/30 -m-8 mb-6 rounded-t-2xl border-b bg-gradient-to-br p-8">
                        <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-x-6 sm:space-y-0">
                            <Avatar className="border-background size-24 border-4 shadow-lg">
                                <AvatarImage
                                    src={user.image?.url ?? defaultImg}
                                    className="object-cover"
                                />
                                <AvatarFallback className="from-primary/20 to-primary/10 text-primary bg-gradient-to-br text-xl font-semibold">
                                    {user?.name?.charAt(0)?.toUpperCase() ||
                                        "U"}
                                </AvatarFallback>
                            </Avatar>

                            <div className="flex-1 text-center sm:text-left">
                                <h1 className="text-card-foreground mb-2 text-3xl font-bold">
                                    {user.name}
                                </h1>

                                <p className="text-muted-foreground mb-4 text-lg">
                                    {user.title}
                                </p>

                                <div className="flex flex-col items-center gap-2 sm:items-start">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="bg-primary/10 text-primary border-primary/20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
                                            <Shield size={12} />
                                            {user.type.charAt(0).toUpperCase() +
                                                user.type.slice(1)}
                                        </span>

                                        <span className="bg-muted/50 text-muted-foreground border-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium">
                                            <UserIcon size={12} />
                                            {user.role}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {canViewRates && (
                                <div className="bg-card/80 border-border/50 flex items-center gap-3 rounded-xl border px-6 py-4 shadow-sm backdrop-blur-sm">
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
                </div>

                {/* Content Grid */}
                <div className="flex w-full flex-col gap-6 lg:flex-row">
                    {/* Contact Information */}
                    <div className="bg-card/50 border-border/50 w-full rounded-2xl border p-6 shadow-lg backdrop-blur-sm">
                        <div className="mb-6 flex items-center gap-2">
                            <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                                <Mail className="size-4" />
                            </div>
                            <h2 className="text-card-foreground text-xl font-bold">
                                Contact Information
                            </h2>
                        </div>

                        <div className="space-y-3">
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
                            <ContactItem
                                icon={<Cake size={16} />}
                                label="Birthday"
                                value={
                                    user.birthday
                                        ? format(
                                              parse(
                                                  user.birthday,
                                                  "yyyy-MM-dd",
                                                  new Date()
                                              ),
                                              "MMMM d"
                                          )
                                        : "N/A"
                                }
                            />
                        </div>
                    </div>

                    {/* Professional Details */}
                    <div className="bg-card/50 border-border/50 w-full rounded-2xl border p-6 shadow-lg backdrop-blur-sm">
                        <div className="mb-6 flex items-center gap-2">
                            <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                                <UserIcon className="size-4" />
                            </div>
                            <h2 className="text-card-foreground text-xl font-bold">
                                Professional Details
                            </h2>
                        </div>

                        <div className="space-y-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
                                    <InfoItem
                                        label="Role"
                                        value={user.role || "N/A"}
                                    />
                                </div>
                                <div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
                                    <InfoItem
                                        label="Title"
                                        value={user.title || "N/A"}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="bg-card/30 border-border/30 flex items-start gap-3 rounded-xl border p-4 backdrop-blur-sm">
                                    <Calendar className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                                    <InfoItem
                                        label="Start Date"
                                        value={
                                            user.startDate
                                                ? format(
                                                      parse(
                                                          user.startDate,
                                                          "yyyy-MM-dd",
                                                          new Date()
                                                      ),
                                                      "MMMM d, yyyy"
                                                  )
                                                : "N/A"
                                        }
                                    />
                                </div>
                                <div className="bg-card/30 border-border/30 flex items-start gap-3 rounded-xl border p-4 backdrop-blur-sm">
                                    <Clock className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                                    <InfoItem
                                        label="Available Hours/Month"
                                        value={
                                            user.availableHoursPerMonth
                                                ? `${user.availableHoursPerMonth}h`
                                                : "115h (default)"
                                        }
                                    />
                                </div>
                            </div>

                            {user.managers && user.managers.length > 0 && (
                                <div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
                                    <div className="mb-3 flex items-center gap-2">
                                        <UsersIcon className="text-muted-foreground size-4" />
                                        <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
                                            Managers
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {user.managers.map((manager) => (
                                            <Link
                                                key={manager.id}
                                                href={`/dashboard/users/${manager.id}`}
                                                className="bg-primary/10 text-primary border-primary/20 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium hover:underline"
                                            >
                                                {manager.name}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {canViewRates && (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="bg-primary/5 border-primary/20 rounded-xl border p-4">
                                        <InfoItem
                                            label="Base rate"
                                            value={
                                                user.baseCostPerHour
                                                    ? `S$ ${user.baseCostPerHour}/hr`
                                                    : "N/A"
                                            }
                                        />
                                    </div>
                                    <div className="bg-primary/5 border-primary/20 rounded-xl border p-4">
                                        <InfoItem
                                            label="Agency rate"
                                            value={
                                                user.agencyCostPerHour
                                                    ? `S$ ${user.agencyCostPerHour}/hr`
                                                    : "N/A"
                                            }
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="border-border/30 mb-6 border-t" />

                        <div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
                            <div className="mb-4 flex items-center gap-2">
                                <div className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-lg">
                                    <FileText className="size-3" />
                                </div>
                                <h3 className="text-card-foreground text-sm font-semibold">
                                    Description
                                </h3>
                            </div>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {user.description || "N/A"}
                            </p>
                        </div>
                    </div>
                </div>

                {canManageAccess && (
                    <div className="bg-card/50 border-border/50 flex w-full flex-col rounded-2xl border p-6 shadow-lg backdrop-blur-sm">
                        <div className="mb-6 flex w-full items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                                    <Key className="size-4" />
                                </div>
                                <h2 className="text-card-foreground text-xl font-bold">
                                    Access Details
                                </h2>
                            </div>

                            <Button
                                onClick={() => {
                                    setOpenAccess(true);
                                }}
                                className="text-primary hover:bg-primary/10 flex cursor-pointer items-center gap-2 transition-colors hover:text-white"
                                variant={"ghost"}
                            >
                                <LuPencilLine className="size-4" />
                                Edit Access
                            </Button>
                        </div>

                        <div className="space-y-3">
                            {user.appAccesses?.map((appAccess, idx) => (
                                <div
                                    key={idx}
                                    className="bg-card/30 border-border/30 hover:bg-card/50 flex justify-between rounded-xl border p-4 backdrop-blur-sm transition-colors"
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
                )}
            </div>

            {canManageLeave && (
                <div className="mx-auto w-full max-w-4xl px-8">
                    <UserLeaveSettings userId={user.id} />
                </div>
            )}

            {canManageAccess && (
                <UserAccess
                    open={openAccess}
                    defaultData={user}
                    setOpen={(v) => setOpenAccess(v)}
                    className="absolute"
                />
            )}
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
        <div className="hover:bg-card/30 border-border/20 hover:border-border/40 flex items-center gap-3 rounded-xl border p-3 backdrop-blur-sm transition-all duration-200">
            <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg shadow-sm">
                {icon}
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
                    {label}
                </p>
                <p className="text-foreground truncate text-sm font-medium">
                    {value}
                </p>
            </div>
        </div>
    );
}

function InfoItem({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-2">
            <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
                {label}
            </p>
            <p className="text-foreground text-sm font-medium">{value}</p>
        </div>
    );
}
