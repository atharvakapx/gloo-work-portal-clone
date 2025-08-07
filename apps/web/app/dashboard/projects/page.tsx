import { RenderProjects } from "@/components/projects/render-projects";

export default function ProjectsPage() {
    return (
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Projects</h1>
            </div>

            <RenderProjects />
        </div>
    );
}
