// INFO: If no allowed roles, all users get access.
import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type {
    announcementRecipientTable,
    announcementTable,
} from "./schemas/announcement";
import type { teamRuleSectionTable } from "./schemas/team-rule";
import type {
    blockOutDateTable,
    clientContactsTable,
    departmentTable,
    leaveApplicationTable,
    leaveBalanceAdjustmentTable,
    leaveBalanceTable,
    leaveDocumentTable,
    leaveSettingsTable,
    publicHolidayTable,
    quotationServiceTable,
    quotationTable,
    serviceCategoryTable,
    serviceTable,
    serviceUsersTable,
    taskAssigneeTable,
    taskLogsTable,
    taskNotesTable,
    taskSubmissionFilesTable,
    taskSubmissionTable,
    taskTable,
    taskTemplateAssigneeTable,
    taskTemplateCategoryTable,
    taskTemplateSubtaskAssigneeTable,
    taskTemplateSubtaskTable,
    taskTemplateTable,
} from "./schemas";
import { appAccessTable } from "./schemas/access";
import {
    accounts,
    sessions,
    userManagerTable,
    users,
    verifications,
} from "./schemas/auth";
import { clientTable } from "./schemas/client";
import { costTable } from "./schemas/cost";
import { expenseItemsTable, expenseTable } from "./schemas/expense";
import { leadLogsTable, leadTable } from "./schemas/lead";
import { passwordAccessTable, passwordTable } from "./schemas/password";
import type { passwordCategoryTable } from "./schemas/password-category";
import {
    campaignFileTable,
    campaignLogsTable,
    campaignTable,
} from "./schemas/poof";
import {
    projectAccessDepartmentTable,
    projectAccessTable,
    projectSubmissionFilesTable,
    projectSubmissionTable,
    projectTable,
} from "./schemas/project";
import { recurrencePatternTable, timeEntryTable } from "./schemas/time";
import { uploadTable } from "./schemas/upload";

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

export type Session = InferSelectModel<typeof sessions>;
export type NewSession = InferInsertModel<typeof sessions>;

export type Account = InferSelectModel<typeof accounts>;
export type NewAccount = InferInsertModel<typeof accounts>;

export type Verification = InferSelectModel<typeof verifications>;
export type NewVerification = InferInsertModel<typeof verifications>;

export type UserManager = InferSelectModel<typeof userManagerTable>;
export type NewUserManager = InferInsertModel<typeof userManagerTable>;

export type Expense = InferSelectModel<typeof expenseTable>;
export type NewExpense = InferInsertModel<typeof expenseTable>;

export type ExpenseItem = InferSelectModel<typeof expenseItemsTable>;
export type NewExpenseItem = InferInsertModel<typeof expenseItemsTable>;

export type AppAccess = InferSelectModel<typeof appAccessTable>;
export type NewAppAccess = InferInsertModel<typeof appAccessTable>;

export type Client = InferSelectModel<typeof clientTable>;
export type NewClient = InferInsertModel<typeof clientTable>;

export type ClientContact = InferSelectModel<typeof clientContactsTable>;
export type NewClientContact = InferInsertModel<typeof clientContactsTable>;

export type Cost = InferSelectModel<typeof costTable>;
export type NewCost = InferInsertModel<typeof costTable>;

export type Lead = InferSelectModel<typeof leadTable>;
export type NewLead = InferInsertModel<typeof leadTable>;

export type LeadLog = InferSelectModel<typeof leadLogsTable>;
export type NewLeadLog = InferInsertModel<typeof leadLogsTable>;

export type Password = InferSelectModel<typeof passwordTable>;
export type NewPassword = InferInsertModel<typeof passwordTable>;

export type PasswordAccess = InferSelectModel<typeof passwordAccessTable>;
export type NewPasswordAccess = InferInsertModel<typeof passwordAccessTable>;

export type Campaign = InferSelectModel<typeof campaignTable>;
export type NewCampaign = InferInsertModel<typeof campaignTable>;

export type CampaignFile = InferSelectModel<typeof campaignFileTable>;
export type NewCampaignFile = InferInsertModel<typeof campaignFileTable>;

export type CampaignLog = InferSelectModel<typeof campaignLogsTable>;
export type NewCampaignLog = InferInsertModel<typeof campaignLogsTable>;

export type Project = InferSelectModel<typeof projectTable>;
export type NewProject = InferInsertModel<typeof projectTable>;

export type ProjectAccess = InferSelectModel<typeof projectAccessTable>;
export type NewProjectAccess = InferInsertModel<typeof projectAccessTable>;

export type ProjectAccessDepartment = InferSelectModel<
    typeof projectAccessDepartmentTable
>;
export type NewProjectAccessDepartment = InferInsertModel<
    typeof projectAccessDepartmentTable
>;

export type ProjectSubmission = InferSelectModel<typeof projectSubmissionTable>;
export type NewProjectSubmission = InferInsertModel<
    typeof projectSubmissionTable
>;

export type ProjectSubmissionFile = InferSelectModel<
    typeof projectSubmissionFilesTable
>;
export type NewProjectSubmissionFile = InferInsertModel<
    typeof projectSubmissionFilesTable
>;

export type RecurrencePattern = InferSelectModel<typeof recurrencePatternTable>;
export type NewRecurrencePattern = InferInsertModel<
    typeof recurrencePatternTable
>;

export type TimeEntry = InferSelectModel<typeof timeEntryTable>;
export type NewTimeEntry = InferInsertModel<typeof timeEntryTable>;

export type Upload = InferSelectModel<typeof uploadTable>;
export type NewUpload = InferInsertModel<typeof uploadTable>;

export type Department = InferSelectModel<typeof departmentTable>;
export type NewDepartment = InferInsertModel<typeof departmentTable>;

export type Quotation = InferSelectModel<typeof quotationTable>;
export type NewQuotation = InferInsertModel<typeof quotationTable>;

export type QuotationService = InferSelectModel<typeof quotationServiceTable>;
export type NewQuotationService = InferInsertModel<
    typeof quotationServiceTable
>;

export type PasswordCategory = InferSelectModel<typeof passwordCategoryTable>;
export type NewPasswordCategory = InferInsertModel<
    typeof passwordCategoryTable
>;

export type ServiceCategory = InferSelectModel<typeof serviceCategoryTable>;
export type NewServiceCategory = InferInsertModel<typeof serviceCategoryTable>;

export type Service = InferSelectModel<typeof serviceTable>;
export type NewService = InferInsertModel<typeof serviceTable>;

export type ServiceUser = InferSelectModel<typeof serviceUsersTable>;
export type NewServiceUser = InferInsertModel<typeof serviceUsersTable>;

export type Task = InferSelectModel<typeof taskTable>;
export type NewTask = InferInsertModel<typeof taskTable>;

export type TaskAssignee = InferSelectModel<typeof taskAssigneeTable>;
export type NewTaskAssignee = InferInsertModel<typeof taskAssigneeTable>;

export type TaskLog = InferSelectModel<typeof taskLogsTable>;
export type NewTaskLog = InferInsertModel<typeof taskLogsTable>;

export type TaskNote = InferSelectModel<typeof taskNotesTable>;
export type NewTaskNote = InferInsertModel<typeof taskNotesTable>;

export type TaskSubmission = InferSelectModel<typeof taskSubmissionTable>;
export type NewTaskSubmission = InferInsertModel<typeof taskSubmissionTable>;

export type TaskSubmissionFile = InferSelectModel<
    typeof taskSubmissionFilesTable
>;
export type NewTaskSubmissionFile = InferInsertModel<
    typeof taskSubmissionFilesTable
>;

export type LeaveApplication = InferSelectModel<typeof leaveApplicationTable>;
export type NewLeaveApplication = InferInsertModel<
    typeof leaveApplicationTable
>;

export type LeaveDocument = InferSelectModel<typeof leaveDocumentTable>;
export type NewLeaveDocument = InferInsertModel<typeof leaveDocumentTable>;

export type LeaveBalance = InferSelectModel<typeof leaveBalanceTable>;
export type NewLeaveBalance = InferInsertModel<typeof leaveBalanceTable>;

export type LeaveBalanceAdjustment = InferSelectModel<
    typeof leaveBalanceAdjustmentTable
>;
export type NewLeaveBalanceAdjustment = InferInsertModel<
    typeof leaveBalanceAdjustmentTable
>;

export type PublicHoliday = InferSelectModel<typeof publicHolidayTable>;
export type NewPublicHoliday = InferInsertModel<typeof publicHolidayTable>;

export type BlockOutDate = InferSelectModel<typeof blockOutDateTable>;
export type NewBlockOutDate = InferInsertModel<typeof blockOutDateTable>;

export type LeaveSettings = InferSelectModel<typeof leaveSettingsTable>;
export type NewLeaveSettings = InferInsertModel<typeof leaveSettingsTable>;

export type TeamRuleSection = InferSelectModel<typeof teamRuleSectionTable>;
export type NewTeamRuleSection = InferInsertModel<typeof teamRuleSectionTable>;

export type Announcement = InferSelectModel<typeof announcementTable>;
export type NewAnnouncement = InferInsertModel<typeof announcementTable>;

export type AnnouncementRecipient = InferSelectModel<
    typeof announcementRecipientTable
>;
export type NewAnnouncementRecipient = InferInsertModel<
    typeof announcementRecipientTable
>;

export type TaskTemplateCategory = InferSelectModel<
    typeof taskTemplateCategoryTable
>;
export type NewTaskTemplateCategory = InferInsertModel<
    typeof taskTemplateCategoryTable
>;

export type TaskTemplate = InferSelectModel<typeof taskTemplateTable>;
export type NewTaskTemplate = InferInsertModel<typeof taskTemplateTable>;

export type TaskTemplateAssignee = InferSelectModel<
    typeof taskTemplateAssigneeTable
>;
export type NewTaskTemplateAssignee = InferInsertModel<
    typeof taskTemplateAssigneeTable
>;

export type TaskTemplateSubtask = InferSelectModel<
    typeof taskTemplateSubtaskTable
>;
export type NewTaskTemplateSubtask = InferInsertModel<
    typeof taskTemplateSubtaskTable
>;

export type TaskTemplateSubtaskAssignee = InferSelectModel<
    typeof taskTemplateSubtaskAssigneeTable
>;
export type NewTaskTemplateSubtaskAssignee = InferInsertModel<
    typeof taskTemplateSubtaskAssigneeTable
>;
