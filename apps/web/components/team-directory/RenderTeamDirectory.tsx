import type { TeamDirectoryUser } from "@gloo-work-portal/api-types";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { getInitials } from "@gloo-work-portal/utils/string";
import Link from "next/link";
import { FaDiscord, FaPhoneAlt } from "react-icons/fa";
import { FaLocationDot } from "react-icons/fa6";
import { IoMail } from "react-icons/io5";

export function RenderTeamDirectory({ data }: { data: TeamDirectoryUser[] }) {
    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {data.map((user) => (
                <Link
                    href={`/dashboard/team-directory/${user.id}`}
                    key={user.id}
                    className="h-full w-full"
                >
                    <div className="bg-card/50 border-border/50 hover:border-primary/40 hover:bg-card/80 group relative flex h-full min-h-[320px] cursor-pointer flex-col rounded-2xl border shadow-sm backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg">
                        {/* Header Section */}
                        <div className="from-primary/10 to-primary/5 border-border/30 flex w-full items-center justify-center border-b bg-gradient-to-br p-6">
                            <Avatar className="border-background size-20 border-4 shadow-lg">
                                <AvatarImage
                                    src={user.image?.url ?? undefined}
                                    alt="profile"
                                />
                                <AvatarFallback className="from-primary/20 to-primary/10 text-primary bg-gradient-to-br text-2xl font-bold">
                                    {getInitials(user.name)}
                                </AvatarFallback>
                            </Avatar>
                        </div>

                        {/* Info Section */}
                        <div className="flex flex-1 flex-col space-y-4 p-6">
                            <div className="space-y-2 text-center">
                                <h2 className="text-card-foreground group-hover:text-primary text-xl font-bold transition-colors duration-200">
                                    {user.name || "Unknown User"}
                                </h2>

                                <div className="flex flex-col items-center gap-2">
                                    {user.title && (
                                        <span className="bg-primary/10 text-primary border-primary/20 rounded-full border px-3 py-1 text-xs font-semibold">
                                            {user.title}
                                        </span>
                                    )}
                                    {user.role && (
                                        <span className="bg-muted/50 text-muted-foreground border-muted rounded-full border px-3 py-1 text-xs font-medium">
                                            {user.role}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="border-border/30 border-t" />

                            {/* Contact info */}
                            <div className="flex-1 space-y-3 text-sm">
                                <InfoRow
                                    icon={
                                        <IoMail className="text-primary/70" />
                                    }
                                    value={user.email}
                                />

                                <InfoRow
                                    icon={
                                        <FaPhoneAlt className="text-primary/70" />
                                    }
                                    value={user.phone}
                                />

                                <InfoRow
                                    icon={
                                        <FaDiscord className="text-primary/70" />
                                    }
                                    value={user.discordUsername}
                                />

                                <InfoRow
                                    icon={
                                        <FaLocationDot className="text-primary/70" />
                                    }
                                    value={user.country}
                                />
                            </div>
                        </div>

                        {/* Hover indicator */}
                        <div className="absolute right-4 top-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <div className="bg-primary h-2 w-2 animate-pulse rounded-full"></div>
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
            <span className="shrink-0">{icon}</span>
            <span className="text-foreground truncate font-medium">
                {value || "N/A"}
            </span>
        </div>
    );
}
