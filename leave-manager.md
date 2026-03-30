# Leave Manager Feature

## Requirements

### User Level

1. Ability to apply for Annual Leave
2. Ability to apply for No Pay Leave
3. Ability to apply for Medical Leave\*
4. Ability to apply for Compassionate Leave\*
5. Ability to apply for National Service Leave\*
6. Ability to apply for Childcare Leave\*
7. Ability to apply for 'Others' Leave (needs to have a mandatory Description field to input details)
8. Ability to apply for Time Off\*\*\* (2-hour blocks within 9:30am - 6:30pm)
9. Ability to view block out dates\*\*
10. Ability to view who else from the team is on leave\*\*
11. Ability to view public holidays for all countries that team members are located in\*\*
12. Ability to view birthdays\*\*
13. Ability to view Leaves booked, taken, and balance for the current year
14. Ability to view off-in-lieu days added
15. Ability to edit their application
16. Connect Google Calendar

\*Medical, Compassionate, National Service, and Childcare Leave applications require a compulsory documentation upload at the time of application.

\*\*Can be viewed in Time Manager AND Leave Manager calendars. When applying for Leave, users can deconflict by viewing who else is not around. Public Holidays are auto-excluded from leave day count. No one can apply for Leave on a block out day.

\*\*\*Time Off applications are applied by blocks of 2 hours instead of days.

### Admin Level

17. View overview of team's Leaves booked, taken, and balance for the current year
18. Ability to approve leave applications (any Leave Manager ADMIN can approve)
19. Ability to apply on behalf of employees
20. Ability to cancel leaves that have been previously approved
21. Ability to add off-in-lieu leaves
22. Ability to add Time Off

### Super Admin Level (everything on Admin Level +)

23. Ability to add Public Holidays for the year for each region separately (configurable regions)
24. Ability to add block out dates
25. Ability to adjust Leave balances
26. Ability to set Annual Leave Quota per person
27. Ability to set Leave Application Limits (concurrent leave limit)

### Notifications (in-app + email)

28. Leave approved/declined (to user)
29. Leave added (to user)
30. Leave application alert (to admins)
31. Upcoming birthday (10 days in advance) (to admin)

---

# Implementation Plan

## User Decisions

- **Calendar**: Leave Manager has own view AND syncs to Time Manager
- **Documentation**: Mandatory at creation for Medical, Compassionate, NS, Childcare
- **Approvers**: Any Leave Manager ADMIN can approve
- **Leave year**: Calendar year (Jan 1 - Dec 31)
- **Time Off**: Special leave type with hours instead of days
- **Leave balance**: Auto-calculated with manual adjustment option
- **Public holidays**: Auto-exclude from leave count
- **Regions**: Configurable by admin
- **Birthdays**: Visible to all team members on calendar

---

## Phase 1: Database Schema

### 1.1 Constants (packages/constants/src/db.ts)

Add ID prefixes:

```
LEAVE_APPLICATION: "lva"
LEAVE_BALANCE: "lvb"
LEAVE_BALANCE_ADJUSTMENT: "lba"
PUBLIC_HOLIDAY: "phd"
BLOCK_OUT_DATE: "bod"
OFF_IN_LIEU: "oil"
```

Add enums:

```typescript
LEAVE_TYPES = {
    ANNUAL,
    NO_PAY,
    MEDICAL,
    COMPASSIONATE,
    NATIONAL_SERVICE,
    CHILDCARE,
    TIME_OFF,
    OTHERS,
};

LEAVE_APPLICATION_STATUS = { PENDING, APPROVED, DECLINED, CANCELLED };

LEAVE_TYPES_REQUIRING_DOCUMENT = [
    MEDICAL,
    COMPASSIONATE,
    NATIONAL_SERVICE,
    CHILDCARE,
];
```

Add notification types:

```typescript
LEAVES: {
    (LEAVE_APPLICATION_SUBMITTED,
        LEAVE_APPROVED,
        LEAVE_DECLINED,
        LEAVE_CANCELLED,
        LEAVE_ADDED_BY_ADMIN,
        OFF_IN_LIEU_ADDED,
        UPCOMING_BIRTHDAY);
}
```

### 1.2 Database Tables (packages/db/src/schemas/leave.ts)

| Table                         | Purpose                      | Key Fields                                                                                                  |
| ----------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `leaveApplicationTable`       | Main leave applications      | userId, leaveType, status, startDate, endDate, startTime/endTime (for TimeOff), totalDays, approvedBy, year |
| `leaveDocumentTable`          | Documents attached to leaves | leaveApplicationId, uploadId                                                                                |
| `leaveBalanceTable`           | Annual balances per user     | userId, year, annualQuota, medicalQuota, childcareQuota                                                     |
| `leaveBalanceAdjustmentTable` | Manual adjustments           | leaveBalanceId, adjustmentType, days, leaveType, reason                                                     |
| `offInLieuTable`              | Off-in-lieu days             | userId, grantedBy, date, hours, isUsed, usedInLeaveApplicationId                                            |
| `publicHolidayTable`          | Public holidays per region   | name, date, region, year                                                                                    |
| `blockOutDateTable`           | Block-out dates              | startDate, endDate, reason, appliesToAll                                                                    |
| `leaveSettingsTable`          | System settings              | maxConcurrentLeaves                                                                                         |

---

## Phase 2: API Routes

### User Routes

| Endpoint                        | Method | Description                                     |
| ------------------------------- | ------ | ----------------------------------------------- |
| `/leaves`                       | POST   | Create leave application                        |
| `/leaves/:id`                   | GET    | Get application details                         |
| `/leaves/:id`                   | PATCH  | Update pending application                      |
| `/leaves/:id`                   | DELETE | Cancel application                              |
| `/users/:userId/leaves`         | GET    | Get user's applications                         |
| `/users/:userId/leaves/balance` | GET    | Get user's leave balance                        |
| `/leaves/calendar`              | GET    | Get team calendar (leaves, holidays, birthdays) |

### Admin Routes

| Endpoint                                  | Method | Description                       |
| ----------------------------------------- | ------ | --------------------------------- |
| `/admin/leaves`                           | GET    | Get all applications with filters |
| `/admin/leaves/apply-on-behalf`           | POST   | Apply for employee                |
| `/admin/leaves/:id/approve`               | PATCH  | Approve application               |
| `/admin/leaves/:id/decline`               | PATCH  | Decline with reason               |
| `/admin/leaves/:id/cancel`                | PATCH  | Cancel approved leave             |
| `/admin/leaves/off-in-lieu`               | POST   | Add off-in-lieu                   |
| `/admin/leaves/time-off`                  | POST   | Add time-off                      |
| `/admin/leaves/balance/adjust`            | PATCH  | Manual balance adjustment         |
| `/admin/leaves/quota`                     | PATCH  | Set annual quota                  |
| `/admin/leaves/settings/concurrent-limit` | PATCH  | Set concurrent limit              |

### Super Admin Routes

| Endpoint                     | Method       | Description                 |
| ---------------------------- | ------------ | --------------------------- |
| `/admin/public-holidays`     | GET/POST     | List/Create holidays        |
| `/admin/public-holidays/:id` | PATCH/DELETE | Update/Delete holiday       |
| `/admin/block-out-dates`     | GET/POST     | List/Create block-out dates |
| `/admin/block-out-dates/:id` | PATCH/DELETE | Update/Delete block-out     |

---

## Phase 3: Business Logic (packages/routes/src/functions/leave.ts)

### Core Functions

1. **calculateLeaveDays(startDate, endDate, isHalfDay, halfDayPeriod, publicHolidays)**
    - Excludes weekends and public holidays
    - Handles half-day calculations

2. **checkBlockOutDates(startDate, endDate)**
    - Returns true if dates overlap with block-out periods

3. **checkConcurrentLeaveLimit(startDate, endDate)**
    - Counts approved leaves per day
    - Returns true if limit exceeded

4. **calculateLeaveBalance(userId, year, leaveType)**
    - Returns { quota, booked, taken, pending, available }

5. **createLeaveApplication(data)**
    - Validates dates, block-out, concurrent limit
    - Creates application + documents
    - Notifies admins

6. **approveLeaveApplication(id, approvedBy)**
    - Updates status
    - Notifies user
    - Syncs to Time Manager

7. **syncLeaveToTimeManager(leaveApplication)**
    - Creates time entry with type="leave"

---

## Phase 4: Frontend Structure

### Pages (apps/web/app/(dashboard)/leave-manager/)

```
leave-manager/
  page.tsx                      # Main calendar view
  apply/page.tsx               # Apply for leave
  applications/
    page.tsx                   # My applications
    [applicationId]/page.tsx   # Application details
  admin/
    page.tsx                   # Admin overview
    applications/page.tsx      # All applications
    public-holidays/page.tsx   # Manage holidays
    block-out-dates/page.tsx   # Manage block-outs
    settings/page.tsx          # Quotas, limits
```

### Key Components (apps/web/components/leave-manager/)

- `leave-manager-calendar.tsx` - FullCalendar with team leaves, holidays, birthdays
- `leave-application-form.tsx` - Apply for leave form
- `leave-balance-card.tsx` - Balance summary display
- `leave-application-list.tsx` - Applications list with filters
- `leave-approval-dialog.tsx` - Approve/decline modal
- `apply-on-behalf-form.tsx` - Admin apply form
- `add-off-in-lieu-form.tsx` - Add OIL modal
- `public-holiday-form.tsx` - Create/edit holiday
- `block-out-date-form.tsx` - Create/edit block-out

### Hooks (apps/web/hooks/leaves/)

- `useLeaveApplications.ts`, `useCreateLeaveApplication.ts`
- `useLeaveBalance.ts`, `useTeamLeaveCalendar.ts`
- `useApproveLeave.ts`, `useDeclineLeave.ts`
- `usePublicHolidays.ts`, `useBlockOutDates.ts`
- `useAddOffInLieu.ts`, `useAdjustLeaveBalance.ts`

---

## Phase 5: Notifications

| Event                       | Recipient | Channels      |
| --------------------------- | --------- | ------------- |
| Leave Application Submitted | Admins    | in_app, email |
| Leave Approved              | User      | in_app, email |
| Leave Declined              | User      | in_app, email |
| Leave Cancelled             | User      | in_app, email |
| Leave Added by Admin        | User      | in_app, email |
| Off-in-Lieu Added           | User      | in_app, email |
| Upcoming Birthday (10 days) | Admins    | in_app        |

---

## Phase 6: Time Manager Integration

When leave is approved:

1. Create time entry with `type: "leave"` in Time Manager
2. Entry appears in both Leave Manager and Time Manager calendars
3. Google Calendar busy slots show leave (via existing integration)

---

## Implementation Checklist

### Week 1: Foundation

- [x] Add constants (LEAVE_TYPES, statuses, ID prefixes, notifications)
- [x] Add types to packages/types
- [x] Create leave.ts schema with all tables
- [x] Create validators in packages/validators/src/leave.ts
- [x] Create API types in packages/api-types/src/leave.ts

### Week 2: Backend

- [x] Create business logic functions
- [x] Implement user leave routes
- [x] Implement admin leave routes
- [x] Implement public holiday routes
- [x] Implement block-out date routes
- [x] Add notification integrations

### Week 3: Frontend - User Features

- [x] Create hooks for all API calls
- [x] Build leave calendar component (FullCalendar)
- [x] Build leave application form
- [x] Build balance card component
- [x] Create user pages (calendar, apply, applications)

### Week 4: Frontend - Admin Features

- [x] Build admin components (approval, on-behalf, adjustments)
- [x] Build public holiday management
- [x] Build block-out date management
- [x] Build settings page (quotas, limits)
- [x] Add to sidebar navigation

### Week 5: Integration & Polish

- [x] Time Manager sync integration
- [x] Birthday reminder cron job
- [ ] Testing and edge cases
- [ ] UI polish

---

## Critical Files

### Created (Backend Complete)

- [x] `packages/db/src/schemas/leave.ts`
- [x] `packages/validators/src/leave.ts`
- [x] `packages/api-types/src/leave.ts`
- [x] `packages/routes/src/functions/leave.ts`
- [x] `packages/routes/src/v1/leaves/route.ts`
- [x] `packages/routes/src/v1/admin/leaves/route.ts`
- [x] `packages/routes/src/v1/admin/public-holidays/route.ts`
- [x] `packages/routes/src/v1/admin/block-out-dates/route.ts`

### Created (Frontend Complete)

- [x] `apps/web/app/dashboard/leave-manager/*` - All leave manager pages
- [x] `apps/web/components/leave-manager/*` - All leave manager components
- [x] `apps/web/hooks/leaves/*` - All leave hooks (26 hooks)
- [x] `apps/api/src/workers/birthday-cron.ts` - Birthday reminder cron job
- [x] `packages/routes/src/functions/leave/birthday-reminder.ts` - Birthday reminder function

### Modified

- [x] `packages/constants/src/db.ts` - Add constants
- [x] `packages/types/src/db.ts` - Add types
- [x] `packages/db/src/schemas/index.ts` - Export leave schema
- [x] `packages/db/src/types.ts` - Add leave types
- [x] `packages/db/src/schemas/auth.ts` - Add birthday field to users
- [x] `packages/routes/src/v1/route.ts` - Register leave routes
- [x] `packages/routes/src/functions/leave/applications.ts` - Add Time Manager sync
- [x] `apps/web/components/dashboard/layout/sidebar-items.ts` - Add Leave Manager nav
