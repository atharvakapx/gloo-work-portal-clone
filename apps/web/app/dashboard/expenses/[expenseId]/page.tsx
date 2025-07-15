const data = {
    submittedBy: "Himanshu",
    type: "project",
    paymentDate: new Date(),
    projectId: "project-999",
    description: "Travel expenses for site visit",
    items: [
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
    ],
};

export default function page() {
    return <div>page</div>;
}
