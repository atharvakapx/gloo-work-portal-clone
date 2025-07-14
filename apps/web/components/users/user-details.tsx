import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { IconBrandDiscord } from "@tabler/icons-react";
import { Mail, MapPin, Phone } from "lucide-react";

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
        <div className="border-border flex max-h-[calc(100dvh-90px)] w-full max-w-3xl flex-col gap-8 overflow-auto rounded-2xl border p-8 shadow-md">
            {/* Avatar and Name */}
            <div className="flex flex-col items-center gap-3">
                <Avatar className="size-28">
                    <AvatarImage src={user.imageUrl} />
                    <AvatarFallback>AJ</AvatarFallback>
                </Avatar>

                <div className="text-center">
                    <h1 className="text-foreground text-2xl font-bold">
                        {user.name}
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        {user.title}
                    </p>
                </div>
            </div>

            <div className="flex w-full flex-col justify-between gap-8 sm:flex-row">
                {/* Contact Section */}
                <div className="space-y-4">
                    <SectionHeading>Contact</SectionHeading>
                    <ContactItem icon={<Mail size={18} />} value={user.email} />
                    <ContactItem
                        icon={<Phone size={18} />}
                        value={user.phone}
                    />
                    <ContactItem
                        icon={<MapPin size={18} />}
                        value={user.country}
                    />
                    <ContactItem
                        icon={<IconBrandDiscord size={18} />}
                        value={user.discordUsername}
                    />
                </div>

                {/* Info Section */}
                <div className="space-y-4">
                    <SectionHeading>Professional</SectionHeading>
                    <InfoRow label="Role" value={user.role} />
                    <InfoRow label="Type" value={user.type} />
                    <InfoRow label="Cost" value={`$${user.costPerHour}/hr`} />
                </div>
            </div>

            {/* Divider */}
            <Separator />

            {/* Description */}
            <div>
                <SectionHeading>Description</SectionHeading>
                <p className="text-muted-foreground text-sm leading-relaxed">
                    {user.description}
                </p>
            </div>
        </div>
    );
}

function ContactItem({
    icon,
    value,
}: {
    icon: React.ReactNode;
    value: string;
}) {
    return (
        <div className="text-muted-foreground flex items-center gap-3 text-sm">
            <span className="text-foreground">{icon}</span>
            <span>{value}</span>
        </div>
    );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
    return (
        <h2 className="text-muted-foreground text-sm font-semibold uppercase tracking-wide">
            {children}
        </h2>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground w-14">{label}</span>
            <span className="text-foreground font-medium">{value}</span>
        </div>
    );
}
