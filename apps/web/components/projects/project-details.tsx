import type { Project } from "@gloo-work-portal/api-types";
import { AddSubmission } from "./add-submission";

export function ProjectDetails({ project }: { project: Project }) {
    return (
        <div className="mx-auto w-full max-w-6xl space-y-10 px-8 py-10">
            <AddSubmission project={project} />
        </div>
    );
}
