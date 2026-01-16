# Suggested Commands

## Development

### Start Development Servers

```bash
# Start all apps (API + Web)
pnpm dev

# Start only API server (port 8000)
pnpm dev:api

# Start only Web app (port 3000)
pnpm dev:web
```

### Start Background Workers

```bash
# Start queue worker (from root)
pnpm api:worker

# Start cron worker (from root)
pnpm api:cron
```

## Building

```bash
# Build all apps and packages
pnpm build

# Build only API
pnpm build:api

# Build only Web
pnpm build:web
```

## Code Quality

### Linting

```bash
# Lint all packages
pnpm lint

# Lint only API
pnpm lint:api

# Lint only Web
pnpm lint:web
```

### Type Checking

```bash
# Type check all packages
pnpm check-types
```

### Formatting

```bash
# Format all files
pnpm format

# Check formatting (no changes)
pnpm format:check
```

## Database Management

**IMPORTANT**: Always ask for permission before running migrations or push commands.

```bash
# Generate migrations after schema changes
pnpm db:generate

# Apply pending migrations
pnpm db:migrate

# Push schema directly (development only, use with caution)
pnpm db:push

# Open Drizzle Studio (database GUI)
pnpm db:studio

# Reset database (DANGEROUS - development only)
pnpm db:reset
```

## Component Management

```bash
# Add new shadcn/ui component
pnpm shadcn:add [component-name]

# Example:
pnpm shadcn:add button
pnpm shadcn:add dialog
```

## Docker

```bash
# Start Docker containers (PostgreSQL, etc.)
pnpm docker:up

# Stop Docker containers
pnpm docker:down
```

## System Utilities (Darwin/macOS)

```bash
# File operations
ls -la                    # List files with details
find . -name "*.ts"       # Find TypeScript files
grep -r "pattern" .       # Search for pattern

# Git operations
git status                # Check current status
git diff                  # See changes
git log --oneline -10     # Recent commits

# Process management
lsof -i :3000             # Check what's using port 3000
lsof -i :8000             # Check what's using port 8000
```

## Useful Development URLs

- Web App: http://localhost:3000
- API Server: http://localhost:8000
- Drizzle Studio: (run `pnpm db:studio` first)
