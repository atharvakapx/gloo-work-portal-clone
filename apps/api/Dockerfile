# Use Node.js 22 Alpine image
FROM node:22-alpine AS base

# Install pnpm and turbo globally
RUN npm install -g pnpm@10.0.0 turbo@^2.5.0

# Set working directory
WORKDIR /app

# Pruner stage - creates minimal dependency tree
FROM base AS pruner
COPY . .
RUN turbo prune api --docker

# Installer stage - installs only necessary dependencies
FROM base AS installer
WORKDIR /app

# First install the dependencies (as they change less often)
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
 
# Build the project
COPY --from=pruner /app/out/full/ .
RUN pnpm build:api

RUN rm -rf node_modules
RUN rm -rf ./apps/api/node_modules
RUN pnpm install --prod --frozen-lockfile --ignore-scripts


# Runner stage - minimal production image
FROM node:22-alpine AS runner
WORKDIR /app

# Install dotenvx for environment variable management
RUN npm install -g @dotenvx/dotenvx

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 hono

# Copy the built application
COPY --from=installer /app/apps/api/dist ./apps/api/dist
COPY --from=installer /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=installer /app/node_modules ./node_modules

# Change ownership of the app directory
RUN chown -R hono:nodejs /app
USER hono

# Expose port (default API port from env)
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8000/v1/health || exit 1

# Start the application
CMD ["dotenvx", "run", "--ignore=MISSING_ENV_FILE", "--", "node", "apps/api/dist/index.js"]