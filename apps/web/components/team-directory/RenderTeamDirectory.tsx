import type { User } from "@gloo-work-portal/api-types";
import { Avatar, AvatarImage } from "@gloo-work-portal/ui/components/avatar";
import { AvatarFallback } from "@radix-ui/react-avatar";
import { BadgeInfo, Briefcase, Link, Mail, MapPin, Phone } from "lucide-react";

export function RenderTeamDirectory({ data }: { data: User[] }) {
    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {data.map((user) => (
                <div
                    key={user.id}
                    className="bg-card border-border flex flex-col overflow-hidden rounded-xl border shadow-md transition-shadow duration-300 hover:shadow-lg"
                >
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
                            {user.name || "N/A"}
                        </h2>

                        <div className="text-muted-foreground flex items-center gap-3 text-sm">
                            <BadgeInfo className="h-4 w-4" />
                            <span>{user.title || "N/A"}</span>
                        </div>

                        <div className="text-muted-foreground flex items-center gap-3 text-sm">
                            <Briefcase className="h-4 w-4" />
                            <span>{user.role || "N/A"}</span>
                        </div>

                        {/* Divider */}
                        <div className="border-border my-4 border-t" />

                        {/* Contact and other info */}
                        <div className="text-foreground space-y-3 text-sm">
                            <InfoRow
                                icon={<Mail className="h-4 w-4" />}
                                value={user.email}
                            />
                            <InfoRow
                                icon={<Phone className="h-4 w-4" />}
                                value={user.phone}
                            />
                            <InfoRow
                                icon={
                                    <Link className="h-4 w-4 text-[#5865F2]" />
                                }
                                value={user.discordUsername}
                            />
                            <InfoRow
                                icon={<MapPin className="h-4 w-4" />}
                                value={user.country}
                            />
                        </div>
                    </div>
                </div>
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
    return (
        <div className="flex items-center gap-3">
            <span className="text-muted-foreground">{icon}</span>
            <span className="truncate">{value || "N/A"}</span>
        </div>
    );
}
