# Gloo Work Portal

A modern full-stack application built with Turborepo, featuring a Next.js frontend, Hono.js API backend, PostgreSQL database with Drizzle ORM, and Better Auth for authentication.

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

The application includes comprehensive database schemas for:

- **Authentication**: User accounts, sessions, and password management
- **Client Management**: Client information and access controls
- **Project Management**: Project tracking and organization
- **Time Tracking**: Time entries and project time management
- **Expense Management**: Cost tracking and expense reporting
- **Lead Management**: Lead generation and tracking
- **File Management**: Upload and file storage
- **Proof Management**: Project proof and validation

### API Endpoints

The Hono.js API (`apps/api`) provides the following endpoints:

- `GET /` - Redirects to API v1
- `GET /v1` - API information and status
- `GET /v1/health` - Health check endpoint

### Tech Stack

- **Frontend**: [Next.js 15](https://nextjs.org/) with [React 19](https://reactjs.org/) and [shadcn/ui](https://ui.shadcn.com/)
- **Backend**: [Hono.js](https://hono.dev/) API server with Node.js runtime
- **Database**: [PostgreSQL](https://postgresql.org/) with [Drizzle ORM](https://orm.drizzle.team/)
- **Authentication**: [Better Auth](https://better-auth.com/) for secure authentication
- **Emailing**: [Resend](https://resend.com/) for sending emails and [React Email](https://react.email/) for building email templates.
- **Language**: [TypeScript](https://www.typescriptlang.org/) for static type checking
- **Linting**: [ESLint](https://eslint.org/) for code linting
- **Formatting**: [Prettier](https://prettier.io) for code formatting
- **Package Manager**: [pnpm](https://pnpm.io/)
- **Monorepo**: [Turborepo](https://turborepo.com/) with hot reloading and caching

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
