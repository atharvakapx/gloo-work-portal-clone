import type { User } from "@gloo-work-portal/api-types";
import { Avatar, AvatarImage } from "@gloo-work-portal/ui/components/avatar";
import { AvatarFallback } from "@radix-ui/react-avatar";
import { BadgeInfo, Briefcase } from "lucide-react";
import Link from "next/link";
import { FaDiscord, FaPhoneAlt } from "react-icons/fa";
import { FaLocationDot } from "react-icons/fa6";
import { IoMail } from "react-icons/io5";

export function RenderTeamDirectory({ data }: { data: User[] }) {
    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {data.map((user) => (
                <Link
                    href={`/dashboard/users/${user.id}`}
                    key={user.id}
                    className="h-full w-full"
                >
                    <div className="bg-card border-border flex h-full flex-col overflow-hidden rounded-xl border shadow-md transition-shadow duration-300 hover:shadow-lg">
                        {/* Header image section */}
                        <div className="bg-muted flex justify-center p-6">
                            <Avatar className="size-24">
                                <AvatarImage
                                    src={user.image?.url ?? undefined}
                                    alt="profile"
                                />

                                <AvatarFallback>
                                    {user.name?.charAt(0)?.toUpperCase() || "U"}
                                </AvatarFallback>
                            </Avatar>
                        </div>

                        {/* Info Section */}
                        <div className="space-y-2 p-6 text-left">
                            <h2 className="text-card-foreground text-xl font-semibold">
                                {user.name || "Unknown User"}
                            </h2>

                            {user.title && (
                                <div className="text-muted-foreground flex items-center gap-3 text-sm">
                                    <BadgeInfo className="h-4 w-4" />
                                    <span>{user.title}</span>
                                </div>
                            )}
                            {user.role && (
                                <div className="text-muted-foreground flex items-center gap-3 text-sm">
                                    <Briefcase className="h-4 w-4" />
                                    <span>{user.role}</span>
                                </div>
                            )}

                            {/* Divider */}
                            <div className="border-border my-4 border-t" />

                            {/* Contact and other info */}
                            <div className="text-foreground space-y-3 text-sm">
                                <InfoRow
                                    icon={<IoMail className="text-lg" />}
                                    value={user.email}
                                />

                                <InfoRow
                                    icon={<FaPhoneAlt className="text-lg" />}
                                    value={user.phone}
                                />

                                <InfoRow
                                    icon={<FaDiscord className="text-lg" />}
                                    value={user.discordUsername}
                                />

                                <InfoRow
                                    icon={<FaLocationDot className="text-lg" />}
                                    value={user.country}
                                />
                            </div>
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}

function InfoRow({
    icon,
    value,
}: {
    icon: React.ReactNode;
    value: string | null;
}) {
    if (!value) return null;

    return (
        <div className="flex items-center gap-3">
            <span className="text-muted-foreground">{icon}</span>
            <span className="truncate">{value || "N/A"}</span>
        </div>
    );
}
