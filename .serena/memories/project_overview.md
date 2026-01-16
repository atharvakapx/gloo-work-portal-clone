# Gloo Work Portal - Project Overview

## Purpose

Gloo Work Portal is an internal business operations management platform for Dokreativ. It provides tools for:

- Project and client management
- Time tracking and task management
- Expense tracking and submission
- Leave management
- Invoice and quotation handling
- User authentication and access control
- Notifications and communication

## Tech Stack

### Frontend (apps/web)

- **Framework**: Next.js 15 with App Router
- **React**: React 19
- **UI Library**: shadcn/ui components with Radix UI primitives
- **State Management**: TanStack React Query for server state
- **Form Handling**: React Hook Form with Zod validation
- **Styling**: Tailwind CSS
- **Icons**: Tabler Icons, Lucide React
- **Rich Text**: Tiptap editor
- **Calendar**: FullCalendar
- **Drag & Drop**: dnd-kit
- **Charts**: Recharts

### Backend (apps/api)

- **Framework**: Hono.js
- **Runtime**: Node.js with tsx for development
- **Background Jobs**: pg-boss for job queues
- **Cron Jobs**: node-cron for scheduled tasks
- **Email**: Resend for transactional emails
- **Error Tracking**: Sentry

### Database

- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Schema Management**: Drizzle Kit for migrations

### Authentication

- **Library**: Better Auth
- **Methods**: Magic links, Google OAuth, session management

### Build & Development

- **Monorepo**: Turborepo
- **Package Manager**: pnpm (v10+)
- **Node Version**: 22+
- **Bundler**: esbuild for API, Next.js for web
- **Environment**: dotenvx for env management

## Repository Structure

```
gloo-work-portal/
├── apps/
│   ├── api/                 # Hono.js API server (port 8000)
│   │   └── src/
│   │       ├── index.ts     # Main entry point
│   │       └── workers/     # Queue and cron workers
│   └── web/                 # Next.js frontend (port 3000)
│       ├── app/             # App Router pages
│       ├── components/      # React components
│       ├── hooks/           # Custom hooks
│       ├── lib/             # Utilities
│       └── utils/           # Helper functions
├── packages/
│   ├── api-types/           # API type definitions (client-side)
│   ├── api-utils/           # API utilities
│   ├── auth/                # Better Auth configuration
│   ├── constants/           # Shared constants
│   ├── db/                  # Drizzle ORM schemas and utilities
│   │   └── src/schemas/     # Database table definitions
│   ├── emails/              # Email templates
│   ├── env/                 # Environment variable handling
│   ├── eslint-config/       # Shared ESLint configuration
│   ├── routes/              # API route handlers (v1, v2)
│   ├── services/            # Storage and external services
│   ├── types/               # Shared TypeScript types
│   ├── typescript-config/   # Shared TypeScript configuration
│   ├── ui/                  # Shared UI components
│   ├── utils/               # Shared utilities
│   └── validators/          # Zod validation schemas
└── turbo.json               # Turborepo configuration
```

## Database Schemas (packages/db/src/schemas/)

- `auth.ts` - Authentication tables (sessions, accounts)
- `client.ts` - Client/customer management
- `project.ts` - Project tracking
- `task.ts` - Task management
- `time.ts` - Time tracking entries
- `expense.ts` - Expense records
- `leave.ts` - Leave/vacation management
- `department.ts` - Department structure
- `notification.ts` - User notifications
- `quotation.ts` - Price quotations
- `project-invoice.ts` - Invoice management
- `upload.ts` - File upload records
- `lead.ts` - Sales leads
- `cost.ts` - Cost tracking
- `service.ts` - Service definitions
- `access.ts` - Access control
- `password.ts` / `password-category.ts` - Password management
- `poof.ts` - Proof of payment

## Key Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `BETTER_AUTH_SECRET` - Authentication secret
- `RESEND_API_KEY` - Email service API key
- `S3_*` - S3-compatible storage configuration
- `NEXT_PUBLIC_API_URL` - Public API URL for frontend
- `GOOGLE_CLIENT_ID/SECRET` - Google OAuth credentials
- `DISCORD_WEBHOOK_URL` - Discord notifications
