# Filtering System Implementation

## Overview

This document describes the comprehensive filtering system implemented for the leads module, including both the leads list and analytics pages. The system is designed to be reusable, type-safe, and future-proof.

## Architecture

### 1. Backend Implementation

#### Type Definitions (`packages/types/src/api.ts`)

Added three new types to support flexible filtering:

```typescript
export type FilterOperator =
    | "eq"
    | "ne"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "between"
    | "in"
    | "notIn"
    | "like"
    | "ilike";

export type FilterCondition = {
    field: string;
    operator: FilterOperator;
    value: string | number | boolean | (string | number)[];
};

export type Filter = {
    conditions: FilterCondition[];
    logic?: "and" | "or";
};
```

The `ApiParams` type was updated to include an optional `filter` property.

**Supported Operators:**

- `eq` - Equal to
- `ne` - Not equal to
- `gt` - Greater than
- `gte` - Greater than or equal to
- `lt` - Less than
- `lte` - Less than or equal to
- `between` - Between two values (requires array of 2 values)
- `in` - In a list of values
- `notIn` - Not in a list of values
- `like` - SQL LIKE pattern match (case-sensitive)
- `ilike` - SQL LIKE pattern match (case-insensitive)

#### Filter Query Builder (`packages/api-utils/src/db.ts`)

Created `buildFilterQuery()` function similar to existing `buildSearchQuery()` and `buildSortQuery()`:

```typescript
export function buildFilterQuery({
    filter,
    table,
    filterColumns,
}: {
    table: PgTable;
    filter?: Filter;
    filterColumns: string[];
}): SQL<unknown> | undefined;
```

**Key Features:**

- Validates field names against allowed columns
- Supports all filter operators
- Combines multiple conditions with AND/OR logic
- Type-safe (no `any` types used)
- Returns `undefined` if no valid filters
- Automatically converts ISO date strings to Date objects for timestamp/date columns

#### Request Parameter Extraction (`packages/utils/src/api.ts`)

Updated `getRequestParams()` to extract filter from query string:

- Filters are passed as JSON-encoded query parameter: `?filter={"conditions":[...],"logic":"and"}`
- Validates JSON structure before parsing
- Gracefully handles invalid JSON

#### Leads API Implementation (`packages/routes/src/functions/lead.ts`)

**Allowed Filter Columns:**

```typescript
const ALLOWED_FILTER_COLUMNS = [
    "createdAt",
    "wonAt",
    "estimatedCloseDate",
    "status",
    "classification",
    "type",
    "confidence",
    "estimatedValue",
    "estimatedCost",
];
```

**Updated Functions:**

- `getAllLeads()` - Applies filters to lead list queries
- `getLeadAnalytics()` - Applies filters to all analytics queries including:
    - Basic aggregates (total leads, avg value, etc.)
    - Average close rate calculation
    - Project income pipeline
    - Retainer income pipeline
    - Status distribution
    - Classification counts
    - Type value sums

#### API Route (`packages/routes/src/v1/leads/analytics/route.ts`)

Updated analytics route to accept and pass filter parameters to `getLeadAnalytics()`.

### 2. Frontend Implementation

#### Hooks

**`useLeads` Hook (`apps/web/hooks/leads/useLeads.ts`)**

- Added `filter` parameter to `Params` type
- Serializes filter as JSON in query string
- Maintains compatibility with existing search and sort

**`useLeadsAnalytics` Hook (`apps/web/hooks/leads/useLeadsAnalytics.ts`)**

- Added `filter` parameter support
- Updated function signature to accept params
- Query key includes filter for proper cache invalidation

#### UI Components

**Date Range Filter Component (`apps/web/components/shared/date-range-filter.tsx`)**
A reusable component for date range selection:

**Features:**

- Uses existing UI components (Calendar, Popover, Button)
- Supports clearing the selection
- Shows formatted date range in button
- Dual calendar view for easy range selection
- Customizable placeholder text

**Props:**

```typescript
type DateRangeFilterProps = {
    value: DateRange;
    onChange: (range: DateRange) => void;
    placeholder?: string;
};
```

**Leads Field Filter Component (`apps/web/components/leads/leads-filter.tsx`)**
A specialized component for filtering leads by field values:

**Features:**

- Multi-select checkboxes for each filter category
- Shows active filter count badge
- Individual clear buttons per category
- Clear all button to reset all filters
- Organized sections for:
    - Status (new, qualified, in_progress, with_client, won, ghosted, lost)
    - Classification (retainer, project)
    - Type (quotation, pitch, tender, sales_deck)
    - Confidence Level (25%, 50%, 75%, 100%)

**Props:**

```typescript
export type LeadFilters = {
    status: string[];
    classification: string[];
    type: string[];
    confidence: number[];
};

type LeadFilterProps = {
    value: LeadFilters;
    onChange: (filters: LeadFilters) => void;
};
```

#### Page Updates

**Leads Page (`apps/web/app/dashboard/leads/page.tsx`)**

- Added `LeadsFilter` component for filtering by status, classification, type, and confidence
- Added two `DateRangeFilter` components:
    - **Creation Date**: Filters by `createdAt` field
    - **Estimated Close Date**: Filters by `estimatedCloseDate` field
- Manages field filters and both date range states independently
- Combines all filters into a single Filter object with AND logic
- Passes combined filter to both table and kanban views
- All filters are visible in both kanban and table views

**Leads Table (`apps/web/components/leads/leads-table.tsx`)**

- Accepts `filter` prop
- Passes filter to `useLeads` hook

**Leads Kanban (`apps/web/components/leads/render-leads.tsx`)**

- Accepts `filter` prop
- Passes filter to `useLeads` hook with `noPagination: true`

**Analytics Page (`apps/web/app/dashboard/leads/analytics/page.tsx`)**

- Added two `DateRangeFilter` components in header:
    - **Creation Date**: Filters by `createdAt` field
    - **Estimated Close Date**: Filters by `estimatedCloseDate` field
- Manages both date range states independently from leads page
- Converts both date ranges to a single Filter object with AND logic
- Passes combined filter to `LeadsAnalytics` component

**Analytics Component (`apps/web/components/leads/leads-analytics.tsx`)**

- Accepts `filter` prop
- Passes filter to `useLeadsAnalytics` hook

## Usage Examples

### Frontend Usage

**Basic Date Range Filter:**

```typescript
const filter: Filter = {
    conditions: [
        {
            field: "createdAt",
            operator: "gte",
            value: "2024-01-01T00:00:00.000Z",
        },
        {
            field: "createdAt",
            operator: "lt",
            value: "2024-12-31T23:59:59.999Z",
        },
    ],
    logic: "and",
};

// Use in hook
const { data } = useLeads({ filter });
```

**Complex Filter Example (Multiple Field Filters):**

```typescript
const filter: Filter = {
    conditions: [
        {
            field: "status",
            operator: "in",
            value: ["qualified", "in_progress", "with_client"],
        },
        {
            field: "classification",
            operator: "in",
            value: ["project"],
        },
        { field: "confidence", operator: "in", value: [75, 100] },
        { field: "estimatedValue", operator: "gte", value: 10000 },
    ],
    logic: "and",
};
```

**Combined Date Ranges and Field Filters:**

```typescript
const filter: Filter = {
    conditions: [
        // Creation date range
        {
            field: "createdAt",
            operator: "gte",
            value: "2024-01-01T00:00:00.000Z",
        },
        {
            field: "createdAt",
            operator: "lt",
            value: "2024-12-31T23:59:59.999Z",
        },
        // Estimated close date range
        {
            field: "estimatedCloseDate",
            operator: "gte",
            value: "2024-03-01T00:00:00.000Z",
        },
        {
            field: "estimatedCloseDate",
            operator: "lt",
            value: "2024-06-30T23:59:59.999Z",
        },
        // Field filters
        { field: "status", operator: "in", value: ["qualified", "won"] },
        { field: "type", operator: "in", value: ["pitch", "tender"] },
    ],
    logic: "and",
};
```

### API Usage

**Query String Format:**

```
GET /leads?filter={"conditions":[{"field":"createdAt","operator":"gte","value":"2024-01-01"}],"logic":"and"}
```

**Multiple Conditions:**

```
GET /lead/analytics?filter={"conditions":[
  {"field":"createdAt","operator":"gte","value":"2024-01-01"},
  {"field":"createdAt","operator":"lte","value":"2024-12-31"},
  {"field":"status","operator":"eq","value":"won"}
],"logic":"and"}
```

## Benefits

1. **Type Safety**: All types are properly defined without using `any`
2. **Reusability**: The filtering system can be easily extended to other modules
3. **Flexibility**: Supports multiple operators and complex conditions
4. **Future-Proof**: Easy to add new filter fields or operators
5. **Consistent Pattern**: Follows the same pattern as existing search and sort utilities
6. **Performance**: Filters are applied at the database level using Drizzle ORM
7. **User-Friendly**: Clean UI for date range selection with visual feedback

## Future Enhancements

The filtering system is designed to be easily extended:

1. **Additional Date Fields**: Add date range filter for `wonAt` (won date)
2. **Value Range Filters**: Add sliders for estimated value and cost ranges
3. **Saved Filters**: Allow users to save and reuse common filter combinations
4. **Default Filters**: Set default filters (e.g., current year) to improve performance
5. **Quick Filters**: Add preset buttons like "This Month", "This Quarter", "High Value Leads", "Closing Soon", etc.
6. **Owner Filter**: Add ability to filter by lead owner
7. **Export Filtered Data**: Allow exporting leads based on current filter criteria
8. **Filter Presets**: Create and share filter templates within teams
9. **Filter Combinations**: Add ability to save and name specific filter combinations for quick access

## Testing Recommendations

1. **Date Range Selection**: Test various date ranges including edge cases
2. **Filter Persistence**: Verify filters are maintained when switching views
3. **Performance**: Test with large datasets to ensure query optimization
4. **Analytics Accuracy**: Verify analytics reflect filtered data correctly
5. **Edge Cases**: Test with no data, single date, same start/end date
6. **API Validation**: Test invalid filter JSON and unauthorized field access

## Implementation Notes

- Date ranges are inclusive of start date and exclusive of end date + 1
- Filter validation occurs on both frontend (TypeScript) and backend (allowed columns)
- Invalid filters are silently ignored rather than throwing errors
- The system is backward compatible - existing API calls without filters work unchanged
- All dates are stored and filtered as ISO 8601 strings in UTC
- The `buildFilterQuery` function automatically detects timestamp/date columns and converts string values to Date objects for Drizzle ORM compatibility
