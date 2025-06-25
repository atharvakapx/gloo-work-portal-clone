# Gloo Work Portal API

A Hono.js API server for the Gloo Work Portal.

## Getting Started

### Development

```bash
pnpm dev
```

The API server will start on port 8000 by default.

### Build

```bash
pnpm build
```

### Production

```bash
pnpm start
```

## Environment Variables

- `PORT` - Server port (default: 8000)

## API Endpoints

- `GET /` - API information
- `GET /health` - Health check
- `GET /api/v1/users` - List users
- `GET /api/v1/users/:id` - Get user by ID

## Tech Stack

- [Hono.js](https://hono.dev/) - Web framework
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [tsx](https://github.com/esbuild-kit/tsx) - TypeScript execution
