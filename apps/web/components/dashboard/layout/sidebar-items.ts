import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import type { AppAccessTypeValue, AppValue } from "@gloo-work-portal/types/db";
import {
    IconAddressBook,
    IconBeach,
    IconBook,
    IconBriefcase,
    IconBuilding,
    IconCashRegister,
    IconClock,
    IconFileInvoice,
    IconFolders,
    IconHierarchy,
    IconKey,
    IconLayoutDashboard,
    IconReceipt,
    IconSpeakerphone,
    IconUserCog,
    type IconProps,
} from "@tabler/icons-react";
import type { ForwardRefExoticComponent, RefAttributes } from "react";

export type TablerIcon = ForwardRefExoticComponent<
    IconProps & RefAttributes<SVGSVGElement>
>;

/**
 * Type for a sub-item inside a sidebar section
 */
export type SidebarSubItem = {
    title: string;
    url: string;
    requiredLevel?: AppAccessTypeValue;
};

/**
 * Type for a top-level sidebar item
 */
export type SidebarItem = {
    title: string;
    url: string;
    icon?: TablerIcon;
    appKey?: AppValue;
    requiredLevel?: AppAccessTypeValue;
    dynamicItems?: boolean;
    items?: SidebarSubItem[];
};

export const SIDEBAR_ITEMS: SidebarItem[] = [
    {
        title: "Dashboard",
        url: "/dashboard",
        icon: IconLayoutDashboard,
    },
    {
        title: "Team Rules",
        url: "/dashboard/house-rules",
        icon: IconBook,
        appKey: APPS.TEAM_RULES,
        requiredLevel: APP_ACCESS_TYPES.USER,
        dynamicItems: true,
        items: [
            {
                title: "Manage Sections",
                url: "/admin",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Announcements",
        url: "/dashboard/announcements",
        icon: IconSpeakerphone,
        appKey: APPS.ANNOUNCEMENTS,
        requiredLevel: APP_ACCESS_TYPES.USER,
        items: [
            {
                title: "View Announcements",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "New Announcement",
                url: "/create",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Team Directory",
        url: "/dashboard/team-directory",
        icon: IconAddressBook,
        appKey: APPS.TEAM_DIRECTORY,
    },
    {
        title: "Expenses",
        url: "/dashboard/expenses",
        icon: IconReceipt,
        appKey: APPS.EXPENSES,
        items: [
            {
                title: "View Expenses",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Submit Expense",
                url: "/create",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "View All Expenses",
                url: "/all",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Password Manager",
        url: "/dashboard/password-manager",
        icon: IconKey,
        appKey: APPS.PASSWORD_MANAGER,
        items: [
            {
                title: "View Passwords",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "View All Passwords",
                url: "/all",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Manage Categories",
                url: "/categories",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Sales Manager",
        url: "/dashboard/leads",
        icon: IconBriefcase,
        appKey: APPS.SALES_MANAGER,
        items: [
            {
                title: "View Leads",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Analytics",
                url: "/analytics",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Trash",
                url: "/archived",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Quotation Generator",
        url: "/dashboard/quotations",
        icon: IconFileInvoice,
        appKey: APPS.QUOTATION_GENERATOR,
        items: [
            {
                title: "View",
                url: "/",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Generate",
                url: "/generate",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Services",
                url: "/services",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Service Categories",
                url: "/service-categories",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Poof Tracker",
        url: "/dashboard/poof",
        icon: IconSpeakerphone,
        appKey: APPS.POOF_TRACKER,
        items: [
            {
                title: "View",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Analytics",
                url: "/analytics",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            // {
            //     title: "Archive",
            //     url: "/archive",
            //     requiredLevel: APP_ACCESS_TYPES.ADMIN,
            // },
        ],
    },
    {
        title: "Cashflow Manager",
        url: "/dashboard/cashflow",
        icon: IconCashRegister,
        appKey: APPS.CASHFLOW_MANAGER,
        items: [
            {
                title: "View",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Costs",
                url: "/costs",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Invoices",
                url: "/invoices",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Project Manager",
        url: "/dashboard/projects",
        icon: IconFolders,
        appKey: APPS.PROJECT_MANAGER,
        items: [
            {
                title: "View Projects",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Create Project",
                url: "/create",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "View All Projects",
                url: "/all",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
            {
                title: "Templates",
                url: "/templates",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Template Categories",
                url: "/template-categories",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
    {
        title: "Time Manager",
        url: "/dashboard/time-manager",
        icon: IconClock,
        appKey: APPS.TIME_MANAGER,
        items: [
            {
                title: "View",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
        ],
    },
    {
        title: "Leave Manager",
        url: "/dashboard/leave-manager",
        icon: IconBeach,
        appKey: APPS.LEAVE_MANAGER,
        items: [
            {
                title: "Calendar",
                url: "",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Apply for Leave",
                url: "/apply",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "My Applications",
                url: "/applications",
                requiredLevel: APP_ACCESS_TYPES.USER,
            },
            {
                title: "Admin",
                url: "/admin",
                requiredLevel: APP_ACCESS_TYPES.ADMIN,
            },
        ],
    },
];

export const SIDEBAR_FOOTER_ITEMS: SidebarItem[] = [
    {
        title: "Manage Clients",
        url: "/dashboard/clients",
        icon: IconBuilding,
        appKey: APPS.CLIENT_MANAGER,
        items: [
            {
                title: "View Clients",
                url: "",
            },
        ],
    },
    {
        title: "Manage Users",
        url: "/dashboard/users",
        icon: IconUserCog,
        requiredLevel: APP_ACCESS_TYPES.ADMIN,
        items: [
            {
                title: "View Users",
                url: "",
            },
        ],
    },
    {
        title: "Departments",
        url: "/dashboard/departments",
        icon: IconHierarchy,
        requiredLevel: APP_ACCESS_TYPES.ADMIN,
    },
];
