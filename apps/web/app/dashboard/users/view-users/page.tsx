import { CreateUser } from "@/components/users/create-user";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import type { CreateUserSchema } from "@gloo-work-portal/validators/user";
import { columns } from "./columns";

const dummyUsers = [
    {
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
        imageId: "https://randomuser.me/api/portraits/women/1.jpg",
    },
    {
        name: "Bob Lee",
        email: "bob.lee@example.com",
        type: "user",
        role: "Developer",
        country: "Canada",
        phone: "+1-555-5678",
        discordUsername: "boblee#5678",
        title: "Backend Developer",
        costPerHour: 60,
        description: "API specialist and backend architect.",
        imageId: "https://randomuser.me/api/portraits/men/2.jpg",
    },
    {
        name: "Chloe Smith",
        email: "chloe.smith@example.com",
        type: "user",
        role: "QA Tester",
        country: "UK",
        phone: "+44-20-1234-5678",
        discordUsername: "chloe_qat#9876",
        title: "QA Analyst",
        costPerHour: 40,
        description: "Ensures bug-free releases.",
        imageId: "https://randomuser.me/api/portraits/women/3.jpg",
    },
    {
        name: "David Patel",
        email: "david.patel@example.com",
        type: "admin",
        role: "Product Manager",
        country: "India",
        phone: "+91-98765-43210",
        discordUsername: "davidpm#4567",
        title: "Product Strategist",
        costPerHour: 80,
        description: "Owns the roadmap and feature planning.",
        imageId: "https://randomuser.me/api/portraits/men/4.jpg",
    },
    {
        name: "Emma Garcia",
        email: "emma.garcia@example.com",
        type: "user",
        role: "UX Designer",
        country: "Spain",
        phone: "+34-612-345-678",
        discordUsername: "emmag#7890",
        title: "Design Lead",
        costPerHour: 55,
        description: "Designs intuitive user experiences.",
        imageId: "https://randomuser.me/api/portraits/women/5.jpg",
    },
] satisfies CreateUserSchema[];

export default function ViewUsersPage() {
    return (
        <div className="h-full w-full space-y-8 p-8">
            <CreateUser />
            <DataTable columns={columns} data={dummyUsers} />
        </div>
    );
}
