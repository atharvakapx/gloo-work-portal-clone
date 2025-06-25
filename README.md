# Gloo Work Portal

A modern full-stack application built with Turborepo, featuring a Next.js frontend and Hono.js API backend.

## What's inside?

This Turborepo includes the following packages/apps:

### Apps and Packages

- `web`: a [Next.js](https://nextjs.org/) app (Frontend)
- `api`: a [Hono.js](https://hono.dev/) API server (Backend)
- `@gloo-work-portal/ui`: a React component library shared across applications
- `@gloo-work-portal/eslint-config`: `eslint` configurations (includes `eslint-config-next` and `eslint-config-prettier`)
- `@gloo-work-portal/typescript-config`: `tsconfig.json`s used throughout the monorepo

Each package/app is 100% [TypeScript](https://www.typescriptlang.org/).

### API Endpoints

The Hono.js API (`apps/api`) provides the following endpoints:

- `GET /` - API information and version
- `GET /health` - Health check endpoint
- `GET /api/v1/users` - List users
- `GET /api/v1/users/:id` - Get user by ID

### Tech Stack

- **Frontend**: [Next.js](https://nextjs.org/) with [React](https://reactjs.org/)
- **Backend**: [Hono.js](https://hono.dev/) API server
- **Language**: [TypeScript](https://www.typescriptlang.org/) for static type checking
- **Linting**: [ESLint](https://eslint.org/) for code linting
- **Formatting**: [Prettier](https://prettier.io) for code formatting
- **Package Manager**: [pnpm](https://pnpm.io/)
- **Monorepo**: [Turborepo](https://turborepo.com/)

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
pnpm dev --filter=api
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
PORT=8000
```

### Project Structure

```
gloo-work-portal/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Hono.js backend API
├── packages/
│   ├── ui/           # Shared React components
│   ├── eslint-config/    # Shared ESLint config
│   └── typescript-config/ # Shared TypeScript config
├── package.json      # Root package.json
├── turbo.json        # Turborepo configuration
└── README.md
```

### Available Scripts

```bash
# Development
pnpm dev              # Start all apps in development mode
pnpm dev --filter=web # Start only web app
pnpm dev --filter=api # Start only API

# Building
pnpm build            # Build all apps and packages
pnpm build --filter=web # Build only web app
pnpm build --filter=api # Build only API

# Linting
pnpm lint             # Lint all packages
pnpm lint --filter=web # Lint only web app

# Type checking
pnpm check-types      # Type check all packages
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
