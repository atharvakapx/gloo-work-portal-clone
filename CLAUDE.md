# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Core Development

- `pnpm dev` - Start all apps in development mode with hot reloading
- `pnpm dev:api` - Start only API server with hot reloading (port 8000)
- `pnpm dev:web` - Start only Next.js web app with hot reloading (port 3000)

### Building

- `pnpm build` - Build all apps and packages
- `pnpm build:api` - Build only the API
- `pnpm build:web` - Build only the web app

### Quality Assurance

- `pnpm lint` - Lint all packages using ESLint
- `pnpm check-types` - Type check all packages with TypeScript
- `pnpm format` - Format all files with Prettier
- `pnpm format:check` - Check for formatting errors

### Database Management

- `pnpm db:generate` - Generate database migrations (run from packages/db)
- `pnpm db:migrate` - Apply database migrations (run from packages/db)
- `pnpm db:studio` - Open Drizzle Studio for database management

### Component Management

- `pnpm shadcn:add [component]` - Add new shadcn/ui component to web app

### Testing Commands

Check individual package.json files in apps/api and apps/web for specific test commands.

## Architecture Overview

This is a Turborepo monorepo with a Next.js frontend and Hono.js API backend.

### Core Applications

- **`apps/web`** - Next.js 15 frontend with React 19 and shadcn/ui components
- **`apps/api`** - Hono.js API server providing REST endpoints

### Shared Packages

- **`packages/auth`** - Better Auth authentication system
- **`packages/db`** - Drizzle ORM with PostgreSQL schemas for users, clients, projects, expenses, time tracking
- **`packages/routes`** - API route definitions and handlers organized by version (v1, v2)
- **`packages/types`** - Shared TypeScript type definitions
- **`packages/ui`** - Shared React component library with shadcn/ui components
- **`packages/utils`** - Utility functions for API calls, date handling, general helpers
- **`packages/validators`** - Zod validation schemas for expenses, login, uploads
- **`packages/emails`** - Resend email templates and sending logic
- **`packages/services`** - Storage and other service utilities

### Key Features

- **Authentication**: Better Auth with magic links and session management
- **Database**: PostgreSQL with comprehensive schemas for business operations
- **UI Components**: shadcn/ui component system with consistent theming
- **File Uploads**: File management system with upload validation
- **Expense Management**: Complete expense tracking and submission system
- **Type Safety**: Full TypeScript coverage across all packages

### Development Workflow

1. Use `pnpm dev` to start both frontend and backend
2. Frontend runs on http://localhost:3000
3. API runs on http://localhost:8000
4. Database changes require running migrations via `pnpm db:migrate`
5. Always run `pnpm lint` and `pnpm check-types` before committing
6. Husky pre-commit hooks automatically format code with Prettier

### Package Dependencies

- Packages depend on each other (e.g., routes uses db, auth, types)
- Apps consume multiple packages (web uses ui, utils, types, auth)
- Build order is managed by Turborepo dependency graph

### Environment Setup

- API requires DATABASE_URL, BETTER_AUTH_SECRET, RESEND_API_KEY
- Check apps/api/.env.example for full environment variable list
- Uses pnpm as package manager (required)
- Node.js version 22+ required
