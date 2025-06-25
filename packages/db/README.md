# @gloo-work-portal/db

Database package using Drizzle ORM with PostgreSQL.

## Usage

```typescript
import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";

// Query users
const allUsers = await db.select().from(users);

// Insert a user
const newUser = await db
    .insert(users)
    .values({
        email: "user@example.com",
        name: "John Doe",
    })
    .returning();
```

## Schema Management

### Generate migrations

```bash
pnpm db:generate
```

### Run migrations

```bash
pnpm db:migrate
```

### Open Drizzle Studio

```bash
pnpm db:studio
```

## Adding New Schemas

1. Create a new schema file in `src/schemas/`
2. Export it from `src/schemas/index.ts`
3. Generate and run migrations

## Environment Variables

Make sure to set the following environment variable:

- `DATABASE_URL`: PostgreSQL connection string
