import { Button } from "@gloo-work-portal/ui/components/button";
import { CheckSquare, Link, ListTodo } from "lucide-react";

export function TasksSection({ projectId }: { projectId: string }) {
    return (
        <div className="bg-card border-border rounded-xl border p-6 shadow-sm">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                        <CheckSquare size={24} className="text-primary" />
                        Tasks
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Manage and track all tasks for this project
                    </p>
                </div>
                <Link href={`/dashboard/projects/${projectId}/tasks`}>
                    <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                        <ListTodo className="mr-2 h-4 w-4" />
                        View All Tasks
                    </Button>
                </Link>
            </div>
        </div>
    );
}
