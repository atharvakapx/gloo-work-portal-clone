export const dummyExpenses = [
    {
        type: "misc",
        paymentDate: new Date(),
        description: "Office snacks for team",
        items: [
            {
                description: "Chips and drinks",
                amount: 45.5,
                includeGst: true,
                fileId: "file-1",
            },
        ],
    },
    {
        type: "project",
        paymentDate: new Date(),
        projectId: "project-123",
        description: "Hardware tools for onsite setup",
        items: [
            {
                description: "HDMI cables and routers",
                amount: 120.75,
                fileId: "file-2",
            },
        ],
    },
    {
        type: "staff",
        paymentDate: new Date(),
        items: [
            {
                description: "Team lunch reimbursement",
                amount: 230,
                includeGst: false,
                fileId: "file-3",
            },
        ],
    },
    {
        type: "misc",
        paymentDate: new Date(),
        description: "Ad-hoc courier charges",
        items: [
            {
                description: "Courier for legal documents",
                amount: 35,
                fileId: "file-4",
            },
        ],
    },
    {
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
        ],
    },
    {
        type: "staff",
        paymentDate: new Date(),
        items: [
            {
                description: "Training reimbursement",
                amount: 100,
                fileId: "file-6",
            },
        ],
    },
    {
        type: "misc",
        paymentDate: new Date(),
        description: "Team celebration",
        items: [
            {
                description: "Cake and decorations",
                amount: 60,
                fileId: "file-7",
            },
        ],
    },
    {
        type: "project",
        paymentDate: new Date(),
        projectId: "project-456",
        description: "Printing project documents",
        items: [
            {
                description: "Color prints",
                amount: 15,
                includeGst: true,
                fileId: "file-8",
            },
        ],
    },
    {
        type: "staff",
        paymentDate: new Date(),
        items: [
            {
                description: "Conference registration fee",
                amount: 500,
                fileId: "file-9",
            },
        ],
    },
    {
        type: "misc",
        paymentDate: new Date(),
        description: "Unexpected admin fee",
        items: [
            {
                description: "Late fee payment",
                amount: 25.99,
                includeGst: false,
                fileId: "file-10",
            },
        ],
    },
];
