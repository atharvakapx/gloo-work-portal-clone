# Leave Manager Client Feedback Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement 6 client feedback changes for the Leave Manager module: country filter on public holidays, rename+recalculate Team Leave Balance card, redesign Per-User Breakdown table columns, hide zero-balance leave cards, add OIL hours field in user settings, and validate Time Off against OIL balance.

**Architecture:** All changes are spread across frontend components and backend balance functions. The API types package bridges backend responses to frontend hooks. No new database tables or migrations are needed — all changes use existing schema.

**Tech Stack:** React/Next.js frontend, Hono.js API backend, Drizzle ORM, PostgreSQL, TanStack Query, shadcn/ui components

---

### Task 1: Add Country Filter to Public Holidays Page

**Files:**

- Modify: `apps/web/components/leave-manager/admin/public-holidays-list.tsx:160-275`

The `usePublicHolidays` hook already accepts a `country` param and the API already supports `?country=` query filtering. We just need to add the dropdown UI.

**Step 1: Add country filter state and dropdown to PublicHolidaysList**

In `apps/web/components/leave-manager/admin/public-holidays-list.tsx`, add a `country` state variable and pass it to `usePublicHolidays`. Add a country `Select` dropdown next to the year selector.

Inside `PublicHolidaysList` component, after the `year` state declaration (line ~161):

```tsx
const [country, setCountry] = useState<string>("");
```

Update the `usePublicHolidays` call (line ~169):

```tsx
const { data, isLoading, isError } = usePublicHolidays({
    year,
    country: country || undefined,
});
```

In the JSX, update the `<div className="flex items-center justify-between">` section (lines ~253-274) to add a country filter between the year selector and the Add button:

```tsx
<div className="flex items-center justify-between">
    <div className="flex items-center gap-2">
        <Select
            value={year.toString()}
            onValueChange={(v) => setYear(parseInt(v))}
        >
            <SelectTrigger className="w-[120px]">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {[2024, 2025, 2026].map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                        {y}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>

        <Select value={country} onValueChange={setCountry}>
            <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Countries" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="">All Countries</SelectItem>
                {Object.entries(SUPPORTED_COUNTRIES).map(([code, name]) => (
                    <SelectItem key={code} value={code}>
                        {name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    </div>

    <Button onClick={() => setShowAddDialog(true)}>
        <IconPlus className="mr-2 h-4 w-4" />
        Add Holiday
    </Button>
</div>
```

Note: `SUPPORTED_COUNTRIES` is already imported in this file.

**Step 2: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 3: Commit**

```
feat: add country filter to public holidays page
```

---

### Task 2: Rename "Total Unused" to "Team Leave Balance" (Annual Leave Only)

**Files:**

- Modify: `packages/routes/src/functions/leave/balance.ts:287-341` (getCompanyLeaveSummary)
- Modify: `packages/api-types/src/leave.ts:251-256` (CompanyLeaveSummary type)
- Modify: `apps/web/components/leave-manager/admin/admin-leave-overview.tsx:186-193`

**Step 1: Update backend `getCompanyLeaveSummary` to add `teamLeaveBalance`**

In `packages/routes/src/functions/leave/balance.ts`, modify `getCompanyLeaveSummary` to add Annual-Leave-only calculation. Add two new queries within the existing `Promise.all`:

Replace the entire `getCompanyLeaveSummary` function (lines 287-341) with:

```typescript
export async function getCompanyLeaveSummary(year: number) {
    const [
        [usedResult],
        [pendingResult],
        [quotaResult],
        [annualQuotaResult],
        [annualUsedResult],
        [annualPendingResult],
    ] = await Promise.all([
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    )
                )
            ),
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.PENDING
                    )
                )
            ),
        db
            .select({
                total: sql<string>`COALESCE(SUM(
                    CAST(${leaveBalanceTable.annualQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.medicalQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.childcareQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.compassionateQuota} AS DECIMAL)
                ), 0)`,
            })
            .from(leaveBalanceTable)
            .where(eq(leaveBalanceTable.year, year)),
        // Annual leave quota only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveBalanceTable.annualQuota} AS DECIMAL)), 0)`,
            })
            .from(leaveBalanceTable)
            .where(eq(leaveBalanceTable.year, year)),
        // Annual leave used only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    ),
                    eq(leaveApplicationTable.leaveType, LEAVE_TYPES.ANNUAL)
                )
            ),
        // Annual leave pending only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.PENDING
                    ),
                    eq(leaveApplicationTable.leaveType, LEAVE_TYPES.ANNUAL)
                )
            ),
    ]);

    const totalUsedDays = Number(usedResult?.total ?? 0);
    const totalPendingDays = Number(pendingResult?.total ?? 0);
    const totalQuotaDays = Number(quotaResult?.total ?? 0);
    const totalUnusedDays = totalQuotaDays - totalUsedDays - totalPendingDays;

    const totalAnnualQuota = Number(annualQuotaResult?.total ?? 0);
    const totalAnnualUsed = Number(annualUsedResult?.total ?? 0);
    const totalAnnualPending = Number(annualPendingResult?.total ?? 0);
    const teamLeaveBalance =
        totalAnnualQuota - totalAnnualUsed - totalAnnualPending;

    return {
        totalUsedDays: totalUsedDays.toFixed(2),
        totalPendingDays: totalPendingDays.toFixed(2),
        totalUnusedDays: totalUnusedDays.toFixed(2),
        totalQuotaDays: totalQuotaDays.toFixed(2),
        teamLeaveBalance: teamLeaveBalance.toFixed(2),
    };
}
```

**Step 2: Update `CompanyLeaveSummary` API type**

In `packages/api-types/src/leave.ts`, update the `CompanyLeaveSummary` type (lines 251-256):

```typescript
export type CompanyLeaveSummary = {
    totalUsedDays: string;
    totalPendingDays: string;
    totalUnusedDays: string;
    totalQuotaDays: string;
    teamLeaveBalance: string;
};
```

**Step 3: Update admin overview to use new field**

In `apps/web/components/leave-manager/admin/admin-leave-overview.tsx`, update the 4th stat card (lines 186-193):

```tsx
<StatCard
    title="Team Leave Balance"
    value={`${companySummary?.teamLeaveBalance ?? "0"} days`}
    description={`Annual leave remaining in ${currentYear}`}
    icon={IconMinus}
/>
```

**Step 4: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 5: Commit**

```
feat: rename Total Unused to Team Leave Balance with annual-only calculation
```

---

### Task 3: Redesign Per-User Breakdown Table

**Files:**

- Modify: `packages/routes/src/functions/leave/balance.ts:343-440` (getUserLeaveBreakdown)
- Modify: `packages/api-types/src/leave.ts:261-269` (UserLeaveBreakdown type)
- Modify: `apps/web/components/leave-manager/admin/admin-leave-overview.tsx:268-313`

**Step 1: Update `UserLeaveBreakdown` API type**

In `packages/api-types/src/leave.ts`, replace the `UserLeaveBreakdown` type (lines 261-269):

```typescript
export type UserLeaveBreakdown = {
    userId: string;
    userName: string | null;
    annualBooked: string;
    annualBalance: string;
    medicalUsed: string;
    othersUsed: string;
    timeOffHoursUsed: string;
};
```

**Step 2: Rewrite `getUserLeaveBreakdown` backend function**

In `packages/routes/src/functions/leave/balance.ts`, replace the entire `getUserLeaveBreakdown` function (lines 343-440):

```typescript
export async function getUserLeaveBreakdown(
    params: ApiParams,
    filters: { year: number; search?: string }
) {
    const { year, search } = filters;

    // Get all users who have a leave balance for this year
    const userConditions = [eq(leaveBalanceTable.year, year)];

    if (search) {
        userConditions.push(ilike(users.name, `%${search}%`));
    }

    const userWhere = and(...userConditions);

    // Get total count of users with leave balance
    const [{ count: totalCount }] = await db
        .select({
            count: sql<number>`COUNT(DISTINCT ${leaveBalanceTable.userId})`,
        })
        .from(leaveBalanceTable)
        .innerJoin(users, eq(leaveBalanceTable.userId, users.id))
        .where(userWhere);

    // Get paginated users with leave balances
    const balanceRows = await db
        .select({
            userId: leaveBalanceTable.userId,
            userName: users.name,
            annualQuota: leaveBalanceTable.annualQuota,
        })
        .from(leaveBalanceTable)
        .innerJoin(users, eq(leaveBalanceTable.userId, users.id))
        .where(userWhere)
        .orderBy(users.name)
        .limit(params.limit)
        .offset(params.offset);

    const userIds = balanceRows.map((r) => r.userId);

    if (userIds.length === 0) {
        return {
            users: [],
            ...getPaginationMetadata({
                paginationParams: params,
                totalItemsCount: totalCount,
            }),
        };
    }

    // Get leave application stats per user per type
    const leaveStats = await db
        .select({
            userId: leaveApplicationTable.userId,
            annualUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.ANNUAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            annualPending: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.ANNUAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.PENDING} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            medicalUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.MEDICAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            othersUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} NOT IN (${LEAVE_TYPES.ANNUAL}, ${LEAVE_TYPES.MEDICAL}, ${LEAVE_TYPES.TIME_OFF}) AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            timeOffHoursUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.TIME_OFF} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalHours} AS DECIMAL) ELSE 0 END), 0)`,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                inArray(leaveApplicationTable.userId, userIds),
                eq(leaveApplicationTable.year, year),
                inArray(leaveApplicationTable.status, [
                    LEAVE_APPLICATION_STATUS.APPROVED,
                    LEAVE_APPLICATION_STATUS.PENDING,
                ])
            )
        )
        .groupBy(leaveApplicationTable.userId);

    const statsMap = new Map(leaveStats.map((s) => [s.userId, s]));

    const usersData = balanceRows.map((row) => {
        const stats = statsMap.get(row.userId);
        const annualQuota = Number(row.annualQuota);
        const annualUsed = Number(stats?.annualUsed ?? 0);
        const annualPending = Number(stats?.annualPending ?? 0);
        const annualBalance = annualQuota - annualUsed - annualPending;

        return {
            userId: row.userId,
            userName: row.userName,
            annualBooked: annualUsed.toFixed(2),
            annualBalance: annualBalance.toFixed(2),
            medicalUsed: Number(stats?.medicalUsed ?? 0).toFixed(2),
            othersUsed: Number(stats?.othersUsed ?? 0).toFixed(2),
            timeOffHoursUsed: Number(stats?.timeOffHoursUsed ?? 0).toFixed(2),
        };
    });

    return {
        users: usersData,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalCount,
        }),
    };
}
```

**Step 3: Update Per-User Breakdown table UI**

In `apps/web/components/leave-manager/admin/admin-leave-overview.tsx`, replace the table headers and body (lines 268-313):

```tsx
<Table>
    <TableHeader>
        <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Booked</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead className="text-right">Medical</TableHead>
            <TableHead className="text-right">Others</TableHead>
            <TableHead className="text-right">Time Off Hours Used</TableHead>
        </TableRow>
    </TableHeader>
    <TableBody>
        {breakdownData.users.map((user) => (
            <TableRow key={user.userId}>
                <TableCell className="font-medium">
                    {user.userName || "Unknown"}
                </TableCell>
                <TableCell className="text-right">
                    {user.annualBooked}
                </TableCell>
                <TableCell className="text-right">
                    {user.annualBalance}
                </TableCell>
                <TableCell className="text-right">{user.medicalUsed}</TableCell>
                <TableCell className="text-right">{user.othersUsed}</TableCell>
                <TableCell className="text-right">
                    {user.timeOffHoursUsed}
                </TableCell>
            </TableRow>
        ))}
    </TableBody>
</Table>
```

**Step 4: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 5: Commit**

```
feat: redesign per-user breakdown table with new columns
```

---

### Task 4: Hide Childcare Leave & Off-in-Lieu Cards When Zero

**Files:**

- Modify: `apps/web/components/leave-manager/leave-balance-cards.tsx:106-167`

**Step 1: Add conditional rendering**

In `apps/web/components/leave-manager/leave-balance-cards.tsx`, update the return JSX in `LeaveBalanceCards` (lines 124-166).

Replace the entire return block with:

```tsx
return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <BalanceCard
            type={LEAVE_TYPES.ANNUAL}
            used={balance.annualUsed}
            pending={balance.annualPending}
            available={balance.annualAvailable}
            quota={balance.annualQuota}
        />
        <BalanceCard
            type={LEAVE_TYPES.MEDICAL}
            used={balance.medicalUsed}
            pending={balance.medicalPending}
            available={balance.medicalAvailable}
            quota={balance.medicalQuota}
        />
        {(Number(balance.childcareQuota) > 0 ||
            Number(balance.childcareUsed) > 0) && (
            <BalanceCard
                type={LEAVE_TYPES.CHILDCARE}
                used={balance.childcareUsed}
                pending={balance.childcarePending}
                available={balance.childcareAvailable}
                quota={balance.childcareQuota}
            />
        )}
        {Number(balance.offInLieuBalance) > 0 && (
            <Card className="py-1">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-1 pt-2">
                    <CardTitle className="text-xs font-medium">
                        Off-in-Lieu
                    </CardTitle>
                    <div className="rounded-full bg-green-500/10 p-1.5">
                        <IconClock className="h-3 w-3 text-green-500" />
                    </div>
                </CardHeader>
                <CardContent className="pb-2">
                    <div className="text-xl font-bold">
                        {balance.offInLieuBalance}
                    </div>
                    <p className="text-muted-foreground text-xs">
                        hours available
                    </p>
                </CardContent>
            </Card>
        )}
    </div>
);
```

**Step 2: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 3: Commit**

```
feat: hide childcare leave and off-in-lieu cards when zero balance
```

---

### Task 5: Add Off-in-Lieu Hours Field in User Leave Settings

**Files:**

- Modify: `apps/web/components/users/user-leave-settings.tsx`

**Step 1: Add OIL grant form to user leave settings**

In `apps/web/components/users/user-leave-settings.tsx`, add imports and state for Off-in-Lieu management. This uses the existing `useAddOffInLieu` hook and `useLeaveBalance` (which already returns `offInLieuBalance`).

Add to imports (top of file):

```tsx
import { useAddOffInLieu } from "@/hooks/leaves";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
```

Inside the `UserLeaveSettings` component, after the existing state declarations and before `useEffect`, add:

```tsx
const [oilHours, setOilHours] = useState("");
const [oilDate, setOilDate] = useState("");
const [oilReason, setOilReason] = useState("");
const { mutateAsync: addOil, isPending: isAddingOil } = useAddOffInLieu();
```

Add a handler function after `handleSave`:

```tsx
async function handleAddOffInLieu() {
    const toast = new ToastNotification("add-off-in-lieu");

    try {
        toast.loading("Adding off-in-lieu hours");
        const response = await addOil({
            userId,
            date: oilDate,
            hours: parseFloat(oilHours) || 0,
            reason: oilReason,
        });

        if (!response.success) {
            throw new Error(response.message);
        }

        toast.success("Off-in-lieu hours added successfully!");
        setOilHours("");
        setOilDate("");
        setOilReason("");
    } catch (error) {
        toast.error("Failed to add off-in-lieu hours", {
            description: getErrorMessage(error),
        });
    }
}
```

In the JSX, after the "Save Quotas" `<Button>` and before the closing `</div>` of the space-y-4 container, add the Off-in-Lieu section:

```tsx
{
    /* Off-in-Lieu Section */
}
<div className="bg-card/30 border-border/30 rounded-xl border p-4 backdrop-blur-sm">
    <div className="mb-3 flex items-center justify-between">
        <Label className="text-sm font-semibold">Off-in-Lieu</Label>
        <div className="bg-muted/50 rounded-md px-3 py-1 text-sm">
            Balance: {balance?.offInLieuBalance ?? "0.00"} hours
        </div>
    </div>
    <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Hours</Label>
                <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="e.g., 4"
                    value={oilHours}
                    onChange={(e) => setOilHours(e.target.value)}
                />
            </div>
            <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Date</Label>
                <DatePicker
                    selected={oilDate ? new Date(oilDate) : undefined}
                    onSelect={(d) => {
                        setOilDate(d ? toUTCDateOnlyISOString(d) : "");
                    }}
                />
            </div>
        </div>
        <div className="space-y-1">
            <Label className="text-muted-foreground text-xs">Reason</Label>
            <Input
                placeholder="e.g., Overtime work on project X"
                value={oilReason}
                onChange={(e) => setOilReason(e.target.value)}
            />
        </div>
        <Button
            variant="outline"
            onClick={handleAddOffInLieu}
            isLoading={isAddingOil}
            disabled={!oilHours || !oilDate || !oilReason}
            className="w-full"
        >
            Grant Off-in-Lieu Hours
        </Button>
    </div>
</div>;
```

**Step 2: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 3: Commit**

```
feat: add off-in-lieu hours management to user leave settings
```

---

### Task 6: Validate Time Off Against Off-in-Lieu Balance

**Files:**

- Modify: `packages/routes/src/functions/leave/applications.ts:76-218` (createLeaveApplication)
- Modify: `packages/routes/src/functions/leave/applications.ts:510-571` (updateLeaveApplication)

**Step 1: Create an OIL balance validation helper**

In `packages/routes/src/functions/leave/applications.ts`, add a new function after the `calculateTimeOffHours` function (after line 74). Also add the `offInLieuTable` import.

Add to the import from `@gloo-work-portal/db/schemas` (line 20-26):

```typescript
import {
    appAccessTable,
    leaveApplicationTable,
    leaveDocumentTable,
    offInLieuTable,
    publicHolidayTable,
    timeEntryTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
```

Add the validation function after `calculateTimeOffHours` (after line 74):

```typescript
async function validateOffInLieuBalance(
    userId: string,
    year: number,
    requestedHours: number,
    excludeApplicationId?: string
) {
    // Get total OIL hours granted
    const [grantedResult] = await db
        .select({
            total: sql<string>`COALESCE(SUM(CAST(${offInLieuTable.hours} AS DECIMAL)), 0)`,
        })
        .from(offInLieuTable)
        .where(
            and(
                eq(offInLieuTable.userId, userId),
                eq(offInLieuTable.year, year)
            )
        );

    const totalGranted = Number(grantedResult?.total ?? 0);

    // Get total Time Off hours already approved
    const [approvedResult] = await db
        .select({
            total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalHours} AS DECIMAL)), 0)`,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                eq(leaveApplicationTable.userId, userId),
                eq(leaveApplicationTable.year, year),
                eq(leaveApplicationTable.leaveType, LEAVE_TYPES.TIME_OFF),
                eq(
                    leaveApplicationTable.status,
                    LEAVE_APPLICATION_STATUS.APPROVED
                )
            )
        );

    const totalApprovedHours = Number(approvedResult?.total ?? 0);

    // Get total Time Off hours pending (exclude self if updating)
    const pendingConditions = [
        eq(leaveApplicationTable.userId, userId),
        eq(leaveApplicationTable.year, year),
        eq(leaveApplicationTable.leaveType, LEAVE_TYPES.TIME_OFF),
        eq(leaveApplicationTable.status, LEAVE_APPLICATION_STATUS.PENDING),
    ];

    if (excludeApplicationId) {
        pendingConditions.push(
            sql`${leaveApplicationTable.id} != ${excludeApplicationId}`
        );
    }

    const [pendingResult] = await db
        .select({
            total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalHours} AS DECIMAL)), 0)`,
        })
        .from(leaveApplicationTable)
        .where(and(...pendingConditions));

    const totalPendingHours = Number(pendingResult?.total ?? 0);

    const available = totalGranted - totalApprovedHours - totalPendingHours;

    if (requestedHours > available) {
        throw new Error(
            `Insufficient Off-in-Lieu balance. Available: ${available.toFixed(2)} hours, Requested: ${requestedHours.toFixed(2)} hours (Used: ${totalApprovedHours.toFixed(2)} hours, Pending: ${totalPendingHours.toFixed(2)} hours)`
        );
    }
}
```

**Step 2: Add validation call in `createLeaveApplication`**

In the `createLeaveApplication` function, after the `totalHours` calculation block (after line ~122, after the `if (data.leaveType === LEAVE_TYPES.TIME_OFF ...)` block), add:

```typescript
if (data.leaveType === LEAVE_TYPES.TIME_OFF && totalHours !== null) {
    await validateOffInLieuBalance(data.userId, year, totalHours);
}
```

Note: `year` is already computed on line 149 as `const year = new Date(data.startDate).getFullYear();`. However, this line is currently AFTER where we need the validation. We need to move the `year` computation before the validation. Move `const year = new Date(data.startDate).getFullYear();` to just before the OIL validation (before the `if (data.leaveType === LEAVE_TYPES.TIME_OFF && totalHours !== null)` block).

**Step 3: Add validation call in `updateLeaveApplication`**

In the `updateLeaveApplication` function, after the `totalHours` recalculation (if times changed), add validation. This requires knowing the leaveType of the existing application.

In `updateLeaveApplication`, update the initial select to also fetch `leaveType` and `totalHours`:

```typescript
const [existing] = await db
    .select({
        id: leaveApplicationTable.id,
        status: leaveApplicationTable.status,
        userId: leaveApplicationTable.userId,
        leaveType: leaveApplicationTable.leaveType,
        startTime: leaveApplicationTable.startTime,
        endTime: leaveApplicationTable.endTime,
        year: leaveApplicationTable.year,
    })
    .from(leaveApplicationTable)
    .where(eq(leaveApplicationTable.id, data.id));
```

After updating `totalHours` in the update data (or if times changed), add:

```typescript
// Validate OIL balance for Time Off updates
if (existing.leaveType === LEAVE_TYPES.TIME_OFF) {
    const newStartTime = data.startTime ?? existing.startTime;
    const newEndTime = data.endTime ?? existing.endTime;

    if (newStartTime && newEndTime) {
        const newTotalHours = calculateTimeOffHours(newStartTime, newEndTime);
        updateData.totalHours = newTotalHours.toFixed(2);
        await validateOffInLieuBalance(
            existing.userId,
            existing.year,
            newTotalHours,
            data.id
        );
    }
}
```

**Step 4: Verify with `pnpm check-types`**

Run: `pnpm check-types`
Expected: No type errors

**Step 5: Commit**

```
feat: validate time off applications against off-in-lieu balance
```

---

### Task 7: Final Verification

**Step 1: Run full type check**

Run: `pnpm check-types`
Expected: No type errors across all packages

**Step 2: Run linter**

Run: `pnpm lint`
Expected: No lint errors

**Step 3: Commit any remaining fixes**

If any lint/type fixes needed, commit them.
