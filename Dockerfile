# =============================================================================
# Stage 1: Builder
# =============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci --frozen-lockfile

# Copy source and build
COPY . .
RUN npm run build

# =============================================================================
# Stage 2: Production
# =============================================================================
FROM node:20-alpine AS prod

# Install dumb-init for proper PID 1 signal handling
RUN apk add --no-cache dumb-init

WORKDIR /app

# Copy built output and production dependencies
COPY --from=builder /app/.output ./
COPY --from=builder /app/node_modules ./node_modules

# Run as non-root user
USER node

ENV NODE_ENV=production
ENV NUXT_HOST=0.0.0.0
ENV NUXT_PORT=3000

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server/index.mjs"]

# =============================================================================
# Stage 3: Development
# =============================================================================
FROM node:20-alpine AS dev

WORKDIR /app

# Install dependencies (dev includes all)
COPY package*.json ./
RUN npm ci

# Copy source (will be overridden by bind mount in dev)
COPY . .

ENV NODE_ENV=development
ENV NUXT_HOST=0.0.0.0
ENV NUXT_PORT=3000

# HMR websocket port
EXPOSE 3000 24678

CMD ["npm", "run", "dev"]
