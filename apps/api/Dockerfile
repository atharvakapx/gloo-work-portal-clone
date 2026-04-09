# Unified Dockerfile for API + Worker
FROM node:24-alpine AS base

# Install pnpm and turbo globally
RUN npm install -g pnpm@10.0.0 turbo@^2.5.0

WORKDIR /app

# Pruner stage - creates minimal dependency tree
FROM base AS pruner
COPY . .
RUN turbo prune api --docker

# Installer stage - installs only necessary dependencies
FROM base AS installer
WORKDIR /app

# First install the dependencies
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
 
# Build the project
COPY --from=pruner /app/out/full/ .
RUN pnpm build:api

# Remove dev dependencies
RUN rm -rf node_modules
RUN rm -rf ./apps/api/node_modules
RUN pnpm install --prod --frozen-lockfile --ignore-scripts

# Runner stage - production image with PM2
FROM node:24-alpine AS runner
WORKDIR /app

# Install PM2 globally and dotenvx
RUN npm install -g pm2 @dotenvx/dotenvx

# Install curl for healthcheck
RUN apk add --no-cache curl

# Create log directories
RUN mkdir -p /app/logs

# Copy the built application
COPY --from=installer /app/apps/api/dist ./apps/api/dist
COPY --from=installer /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=installer /app/node_modules ./node_modules

# Copy PM2 ecosystem config
COPY --from=installer /app/apps/api/ecosystem.config.js ./apps/api/

# Expose API port
EXPOSE 8000

# Add healthcheck
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD curl -f http://localhost:8000/v1/health || exit 1

# Start both API and Worker with PM2
CMD ["dotenvx", "run", "--ignore=MISSING_ENV_FILE", "--", "pm2-runtime", "start", "apps/api/ecosystem.config.js"]