# Leave Manager Client Feedback Changes - Design

## Change 1: Public Holidays - Country Filter

Add a country filter dropdown next to the existing year selector on the Public Holidays admin page. Uses `SUPPORTED_COUNTRIES` constants + "All Countries" default. Filters via API query param.

**Files**: `public-holidays-list.tsx`, `usePublicHolidays` hook

## Change 2: Admin Overview - "Team Leave Balance" Card

Rename "Total Unused" to "Team Leave Balance". Change calculation to only Annual Leave: `totalAnnualQuota - annualUsed - annualPending`.

**Files**: `balance.ts` (`getCompanyLeaveSummary`), `admin-leave-overview.tsx`

## Change 3: Per-User Breakdown Table - New Columns

Replace current columns (Quota/Used/Pending/Declined/Remaining) with:

| Name | Booked | Balance | Medical | Others | Time Off Hours Used |

- **Booked**: Annual Leave days taken (approved only)
- **Balance**: Annual Leave remaining (annualQuota - annualUsed - annualPending)
- **Medical**: Medical Leave days taken (approved only)
- **Others**: All other approved leave types except Annual, Medical, and Time Off
- **Time Off Hours Used**: Total approved Time Off hours (unit: hours, not days)

**Files**: `balance.ts` (`getUserLeaveBreakdown`), `admin-leave-overview.tsx`

## Change 4: Hide Childcare Leave & Off-in-Lieu When 0

On user Leave Manager dashboard, only show Childcare Leave card if quota > 0 or used > 0. Only show Off-in-Lieu card if balance > 0. Default view: Annual Leave + Medical Leave only.

**Files**: `leave-balance-cards.tsx`

## Change 5: Off-in-Lieu Hours Field in User Leave Settings

Add an Off-in-Lieu section in the user leave settings form (Manage User page). Shows current OIL balance (read-only) and provides a form to grant additional hours with date and reason.

**Files**: `user-leave-settings.tsx`, existing `addOffInLieu` API

## Change 6: Off-in-Lieu Balance Validation on Time Off

When creating or updating a Time Off leave application, validate that requested hours do not exceed available Off-in-Lieu balance.

Available = total granted OIL hours - approved Time Off hours - pending Time Off hours

Edge cases:

- OIL balance is 0 -> blocked
- Exceeds remaining balance -> blocked
- Updating pending Time Off -> excludes self from pending calc
- Multiple pending requests -> all counted against balance
- Apply on behalf -> same validation

**Files**: `applications.ts` (`createLeaveApplication`, `updateLeaveApplication`)
