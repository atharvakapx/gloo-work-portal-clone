"use client";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Separator } from "@radix-ui/react-dropdown-menu";
import { IconBrandDiscord } from "@tabler/icons-react";
import {
    DollarSign,
    FileText,
    Mail,
    MapPin,
    Phone,
    Shield,
    User,
} from "lucide-react";
import type React from "react";

const user = {
    name: "Alice Johnson",
    email: "alice.johnson@example.com",
    type: "admin",
    role: "Team Lead",
    country: "USA",
    phone: "+1-555-1234",
    discordUsername: "alicej#1234",
    title: "Frontend Engineer",
    costPerHour: 50,
    description: "Handles all things UI.",
    imageUrl: "https://github.com/shadcn.png",
};

export function UserDetails() {
    return (
        <div className="mx-auto max-w-4xl space-y-6 p-8">
            {/* Header Section */}
            <div className="bg-card rounded-xl border p-8 shadow-sm">
                <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-x-6 sm:space-y-0">
                    <Avatar className="border-border size-24 border-2">
                        <AvatarImage
                            src={user.imageUrl}
                            className="object-cover"
                        />
                        <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                            AJ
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
                                <User size={12} />
                                {user.role}
                            </span>
                        </div>
                    </div>

                    <div className="bg-primary/5 flex items-center gap-2 rounded-lg border px-4 py-2">
                        <DollarSign size={20} className="text-primary" />
                        <span className="text-foreground text-2xl font-bold">
                            ${user.costPerHour}
                        </span>
                        <span className="text-muted-foreground text-sm">
                            /hr
                        </span>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="flex flex-col gap-6 lg:flex-row">
                {/* Contact Information */}
                <div className="bg-card rounded-xl border p-6 shadow-sm">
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
                            value={user.phone}
                        />
                        <ContactItem
                            icon={<MapPin size={16} />}
                            label="Location"
                            value={user.country}
                        />
                        <ContactItem
                            icon={<IconBrandDiscord size={16} />}
                            label="Discord"
                            value={user.discordUsername}
                        />
                    </div>
                </div>

                {/* Professional Details */}
                <div className="bg-card rounded-xl border p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                        <User className="text-primary size-5" />
                        <h2 className="text-foreground text-lg font-semibold">
                            Professional Details
                        </h2>
                    </div>

                    <div className="mb-6 grid gap-4 sm:grid-cols-2">
                        <InfoItem label="Role" value={user.role} />
                        <InfoItem label="Type" value={user.type} />
                        <InfoItem label="Title" value={user.title} />
                        <InfoItem
                            label="Rate"
                            value={`$${user.costPerHour}/hr`}
                        />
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
                            {user.description}
                        </p>
                    </div>
                </div>
            </div>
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
