import type { TeamDirectoryUser } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconBrandDiscord } from "@tabler/icons-react";
import { format, parse } from "date-fns";
import { Cake, Mail, MapPin, Phone, User as UserIcon } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { FaArrowLeftLong } from "react-icons/fa6";

const defaultImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export function TeamDirectoryUserDetails({
    user,
}: {
    user: TeamDirectoryUser;
}) {
    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
                <Button asChild variant="ghost">
                    <Link href="/dashboard/team-directory">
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
                                        {user.title && (
                                            <span className="bg-primary/10 text-primary border-primary/20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
                                                {user.title}
                                            </span>
                                        )}
                                        {user.role && (
                                            <span className="bg-muted/50 text-muted-foreground border-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium">
                                                <UserIcon size={12} />
                                                {user.role}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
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

                            {user.department && (
                                <div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
                                    <InfoItem
                                        label="Department"
                                        value={user.department.name}
                                    />
                                </div>
                            )}
                        </div>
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
