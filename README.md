# Gloo Work Portal

A comprehensive business management portal built with Turborepo, featuring a Next.js frontend, Hono.js API backend, PostgreSQL database with Drizzle ORM, and Better Auth for authentication. The platform provides tools for project management, time tracking, expense reporting, sales pipeline, and more.

## Features

- **House Rules** - Company knowledge base with policies, guidelines, and team information
- **Team Directory** - Employee directory with search and contact information
- **Expense Management** - Submit, track, and manage expense claims with payment status
- **Password Manager** - Secure credential storage with categories and access control
- **Sales Manager (Leads)** - Lead pipeline with kanban board, table view, and analytics
- **Quotation Generator** - Create and manage service-based quotations
- **Poof Tracker (Campaigns)** - Campaign tracking with billing status and analytics
- **Cashflow Manager** - Revenue tracking, cost management, and financial trends
- **Project Manager** - Project and task management with submissions, notes, and activity logs
- **Time Manager** - Time entry tracking with calendar view and Google Calendar integration
- **Admin Management** - User, client, and department administration with role-based access

## What's inside?

This Turborepo includes the following packages/apps:

### Apps and Packages

- `web`: a [Next.js](https://nextjs.org/) app with [shadcn/ui](https://ui.shadcn.com/) (Frontend)
- `api`: a [Hono.js](https://hono.dev/) API server (Backend)
- `@gloo-work-portal/auth`: authentication package using [Better Auth](https://better-auth.com/)
- `@gloo-work-portal/constants`: shared constants across the application
- `@gloo-work-portal/db`: database package with [Drizzle ORM](https://orm.drizzle.team/) and PostgreSQL
- `@gloo-work-portal/emails`: email templates and sending logic using [Resend](https://resend.com/) and [React Email](https://react.email/)
- `@gloo-work-portal/env`: environment variable configurations
- `@gloo-work-portal/routes`: API route definitions and handlers
- `@gloo-work-portal/types`: shared TypeScript type definitions
- `@gloo-work-portal/ui`: a React component library shared across applications
- `@gloo-work-portal/utils`: utility functions and helpers
- `@gloo-work-portal/eslint-config`: `eslint` configurations (includes `eslint-config-next` and `eslint-config-prettier`)
- `@gloo-work-portal/typescript-config`: `tsconfig.json`s used throughout the monorepo

Each package/app is 100% [TypeScript](https://www.typescriptlang.org/).

### Database Schema

The application uses PostgreSQL with Drizzle ORM. Database tables are organized by domain:

**Authentication**

- `users` - User accounts with roles and profile information
- `sessions` - Active user sessions
- `accounts` - OAuth and authentication provider accounts
- `verifications` - Email and magic link verifications

**Projects & Tasks**

- `projects` - Project details with client associations
- `project_access` - User access permissions per project
- `project_submissions` - Project work submissions with files
- `tasks` - Task definitions within projects
- `task_assignees` - Task-to-user assignments
- `task_logs` - Task activity and status change logs
- `task_notes` - Notes and comments on tasks
- `task_submissions` - Task deliverable submissions

**Clients**

- `clients` - Client organizations and details
- `client_contacts` - Contact persons for each client

**Finance**

- `expenses` - Expense claims with payment tracking
- `expense_items` - Line items within expenses
- `costs` - Recurring and one-time business costs
- `quotations` - Generated quotations
- `quotation_services` - Services included in quotations

**Time Tracking**

- `time_entries` - Time logs with recurrence support

**Sales & Campaigns**

- `leads` - Sales leads with status and confidence tracking
- `lead_logs` - Lead activity history
- `campaigns` - Marketing/project campaigns
- `campaign_files` - Files attached to campaigns
- `campaign_logs` - Campaign activity history

**Services**

- `services` - Service catalog items
- `service_categories` - Service categorization
- `service_users` - Service-to-user assignments with hours

**System**

- `passwords` - Securely stored credentials
- `password_categories` - Password organization
- `notifications` - Multi-channel notifications
- `notification_recipients` - Notification delivery tracking
- `uploads` - File upload metadata
- `departments` - Department organization
- `app_access` - Feature-level access control per user

### API Endpoints

The Hono.js API (`apps/api`) provides a comprehensive REST API with the following route modules:

**Core**

- `/auth/*` - Authentication endpoints via Better Auth (magic links, sessions)
- `/v1/health` - Health check endpoint

**Resources**

- `/v1/users` - User management and profile operations
- `/v1/clients` - Client organization management
- `/v1/departments` - Department administration
- `/v1/projects` - Project CRUD with access control
- `/v1/tasks` - Task management with submissions, notes, and logs
- `/v1/expenses` - Expense submission and payment tracking
- `/v1/costs` - Business cost management
- `/v1/cashflow` - Financial analytics and reporting
- `/v1/time-entries` - Time tracking entries
- `/v1/calendar` - Google Calendar integration
- `/v1/leads` - Sales lead pipeline management
- `/v1/campaigns` - Campaign tracking and management
- `/v1/passwords` - Secure credential storage
- `/v1/password-categories` - Password categorization
- `/v1/services` - Service catalog management
- `/v1/service-categories` - Service categorization
- `/v1/quotations` - Quotation generation
- `/v1/uploads` - File upload handling
- `/v1/notifications` - Notification management

All endpoints implement role-based access control (ADMIN, USER, TEAM_MEMBER) and app-level permissions.

### Tech Stack

**Frontend**

- [Next.js 15](https://nextjs.org/) with [React 19](https://reactjs.org/)
- [shadcn/ui](https://ui.shadcn.com/) component library with [Radix UI](https://www.radix-ui.com/) primitives
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [TanStack Query](https://tanstack.com/query) for server state management
- [TanStack Table](https://tanstack.com/table) for data tables
- [FullCalendar](https://fullcalendar.io/) for calendar views
- [Tiptap](https://tiptap.dev/) for rich text editing
- [dnd-kit](https://dndkit.com/) for drag and drop
- [Recharts](https://recharts.org/) for data visualization
- [React Hook Form](https://react-hook-form.com/) with [Zod](https://zod.dev/) for form validation

**Backend**

- [Hono.js](https://hono.dev/) API server with Node.js runtime
- [PostgreSQL](https://postgresql.org/) with [Drizzle ORM](https://orm.drizzle.team/)
- [Better Auth](https://better-auth.com/) for authentication (magic links, sessions)
- [pg-boss](https://github.com/timgit/pg-boss) for job queue management
- [Sentry](https://sentry.io/) for error tracking
- S3-compatible storage (Cloudflare R2) for file uploads

**Email & Notifications**

- [Resend](https://resend.com/) for sending emails
- [React Email](https://react.email/) for email templates
- Multi-channel notifications (in-app, email)

**Development**

- [TypeScript](https://www.typescriptlang.org/) for static type checking
- [ESLint](https://eslint.org/) for code linting
- [Prettier](https://prettier.io) for code formatting
- [Husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/okonet/lint-staged) for pre-commit hooks
- [pnpm](https://pnpm.io/) package manager
- [Turborepo](https://turborepo.com/) for monorepo management with caching

### Getting Started

Install dependencies:

```bash
pnpm install
```

### Build

To build all apps and packages, run the following command:

```bash
pnpm build
```

You can build a specific package by using a [filter](https://turborepo.com/docs/crafting-your-repository/running-tasks#using-filters):

```bash
# Build just the web app
pnpm build --filter=web

# Build just the API
pnpm build --filter=api
```

### Development

To develop all apps and packages, run the following command:

```bash
pnpm dev
```

This will start:

- **Web app** on [http://localhost:3000](http://localhost:3000)
- **API server** on [http://localhost:8000](http://localhost:8000)

You can develop a specific package by using a [filter](https://turborepo.com/docs/crafting-your-repository/running-tasks#using-filters):

```bash
# Develop just the web app (Next.js)
pnpm dev --filter=web

# Develop just the API (Hono.js)
pnpm dev:api
```

### Database Management

The project uses Drizzle ORM for database management. Available database commands:

```bash
# Generate database migrations
pnpm --filter=db db:generate

# Run database migrations
pnpm --filter=db db:migrate

# Open Drizzle Studio for database management
pnpm --filter=db db:studio
```

### Authentication

Generate auth schema:

```bash
# Generate authentication schema
pnpm --filter=auth auth:generate
```

### Production

To run the production build:

```bash
# Build all apps
pnpm build

# Start the web app in production mode
pnpm --filter=web start

# Start the API in production mode
pnpm --filter=api start
```

### Environment Variables

#### API (`apps/api`)

Create a `.env` file in `apps/api/` with:

```bash
# Server Configuration
PORT=8000

# Database Configuration
DATABASE_URL="postgresql://username:password@localhost:5432/gloo_work_portal"

# Authentication Configuration
BETTER_AUTH_SECRET="your-secret-key-here"
BETTER_AUTH_URL="http://localhost:8000"

# Emailing Configuration
RESEND_API_KEY="your-resend-api-key"
```

### Project Structure

```
gloo-work-portal/
├── apps/
│   ├── web/              # Next.js frontend
│   └── api/              # Hono.js backend API
├── packages/
│   ├── auth/             # Better Auth authentication
│   ├── constants/        # Shared constants
│   ├── db/               # Drizzle ORM database
│   ├── emails/           # Email templates and sending
│   ├── env/              # Environment configurations
│   ├── routes/           # API route definitions
│   ├── types/            # TypeScript type definitions
│   ├── ui/               # Shared React components
│   ├── utils/            # Utility functions
│   ├── eslint-config/    # Shared ESLint config
│   └── typescript-config/ # Shared TypeScript config
├── package.json          # Root package.json
├── turbo.json            # Turborepo configuration
└── README.md
```

### Available Scripts

```bash
# Development
pnpm dev              # Start all apps in development mode with hot reloading
pnpm dev:api          # Start only API with hot reloading

# Building
pnpm build            # Build all apps and packages
pnpm build:api        # Build only API

# Linting and Type Checking
pnpm lint             # Lint all packages
pnpm check-types      # Type check all packages
pnpm format           # Format all files
pnpm format:check     # Check for formatting errors

# UI Components
pnpm shadcn:add [component] # Add a new shadcn/ui component to the web app

# Database
pnpm --filter=db db:generate  # Generate database migrations
pnpm --filter=db db:migrate   # Run database migrations
pnpm --filter=db db:studio    # Open Drizzle Studio
```

### Remote Caching

Turborepo can use a technique known as [Remote Caching](https://turborepo.com/docs/core-concepts/remote-caching) to share cache artifacts across machines, enabling you to share build caches with your team and CI/CD pipelines.

By default, Turborepo will cache locally. To enable Remote Caching you will need an account with Vercel. If you don't have an account you can [create one](https://vercel.com/signup?utm_source=turborepo-examples), then enter the following commands:

```bash
pnpm exec turbo login
pnpm exec turbo link
```

## Useful Links

Learn more about the power of Turborepo:

- [Tasks](https://turborepo.com/docs/crafting-your-repository/running-tasks)
- [Caching](https://turborepo.com/docs/crafting-your-repository/caching)
- [Remote Caching](https://turborepo.com/docs/core-concepts/remote-caching)
- [Filtering](https://turborepo.com/docs/crafting-your-repository/running-tasks#using-filters)
- [Configuration Options](https://turborepo.com/docs/reference/configuration)
- [CLI Usage](https://turborepo.com/docs/reference/command-line-reference)

### Code Quality and CI/CD

This project is configured with a suite of tools to ensure high code quality and a streamlined development workflow.

#### Pre-commit Hooks

[Husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/okonet/lint-staged) are set up to run automated checks before each commit. When you commit, `lint-staged` will automatically format your staged files with [Prettier](https://prettier.io), ensuring consistent code style across the entire codebase.

#### Continuous Integration

A [GitHub Actions](https://github.com/features/actions) workflow is configured in `.github/workflows/ci.yml`. This workflow triggers on every push and pull request to the `main` branch and runs the following checks:

- **Formatting**: Verifies that the code adheres to the Prettier rules.
- **Linting**: Catches common code style and error-prone patterns using ESLint.
- **Type Checking**: Ensures type safety with TypeScript.

This helps maintain code quality and prevent regressions from being merged into the main branch.
