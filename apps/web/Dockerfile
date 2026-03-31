# Dockerfile for Next.js Web App
FROM node:24-alpine AS base

RUN npm install -g pnpm@10.0.0 turbo@^2.5.0

WORKDIR /app

# Pruner stage - creates minimal dependency tree for the web app
FROM base AS pruner
COPY . .
RUN turbo prune web --docker

# Installer stage - installs dependencies and builds
FROM base AS installer
WORKDIR /app

COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID

COPY --from=pruner /app/out/full/ .
RUN pnpm --filter=web exec next build

# Runner stage - production image
FROM node:24-alpine AS runner
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=installer /app/apps/web/public ./apps/web/public
COPY --from=installer /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=installer /app/apps/web/.next/standalone ./

RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/web/server.js"]
