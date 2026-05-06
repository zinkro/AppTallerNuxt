# Docker Deployment — AppTallerNuxt

## Overview

AppTallerNuxt now follows the enterprise Docker pattern from **sbo9v2** for consistency and production-readiness.

**Architecture**:
- **Single Dockerfile** with 4 multi-stage builds (base → development → builder → production)
- **Integrated Nginx** as reverse proxy + SSL/TLS terminator
- **Unified docker-compose.yml** with profiles for dev/prod separation
- **Centralized certificates** via Let's Encrypt at `/etc/letsencrypt/live/{SSL_DOMAIN}/`

---

## Quick Start

### Prerequisites

1. **Network exists**:
   ```bash
   docker network create container-net --driver bridge
   ```

2. **Certificates exist** (only for production):
   ```bash
   # Assuming certbot has renewed Let's Encrypt certs:
   /etc/letsencrypt/live/apptaller.autovidrios.cl/
   ├── fullchain.pem
   └── privkey.pem
   ```

### Development

Start development environment with hot reload:

```bash
# Starts: app (dev) + redis + nginx (SSL proxy on port 63443)
docker compose --profile dev up

# Access at: https://localhost:63443
# Nginx ports: 63000 (HTTP) → 63443 (HTTPS)
# HMR port: 63678 (Vite hot module replacement)
```

**Services**:
- `apptaller_dev_svc` — Node.js dev server (npm run dev)
- `apptaller_redis_dev` — Redis at 172.18.0.21:6379
- `apptaller_prod_svc` — Nginx at 172.18.0.20

**Bind mounts**:
- `./ → /usr/src/app` (live code reload)
- `/etc/letsencrypt → /etc/letsencrypt:ro` (certificates, read-only)

### Production

Deploy production release:

```bash
# Starts: app (prod) + nginx (SSL on ports 80/443)
docker compose --profile prod up -d

# Access at: https://apptaller.autovidrios.cl
# Ports: 80 (HTTP → HTTPS redirect) + 443 (HTTPS)
```

**Services**:
- `apptaller_prod_svc` — Node.js production (node .output/server/index.mjs)
- `apptaller_prod_svc` (Nginx integrated)

**Resource limits**:
- CPU: 2 CPUs (limit) / 0.5 CPUs (reservation)
- Memory: 1GB (limit) / 256MB (reservation)

---

## Configuration

### Environment Variables

#### Development (`.env.dev`)
```bash
NODE_ENV=development
NUXT_API_SECRET=dev-secret-key-change-in-prod
SAP_API_URL=https://sbo9dataapi.autovidrios.cl/api/v2
SBO9_API_URL=http://172.18.0.15:8080  # Docker network
REDIS_URL=redis://redis:6379
LOG_LEVEL=debug
NUXT_PUBLIC_ENABLE_AUTH=true
```

#### Production (`.env.prod`)
```bash
NODE_ENV=production
NUXT_API_SECRET=${NUXT_API_SECRET}           # Set via CI/CD or export
SAP_API_URL=https://sbo9dataapi.autovidrios.cl/api/v2
SBO9_API_URL=https://sbo9dataapi.autovidrios.cl/api
REDIS_URL=${REDIS_URL}                       # Must be set
LOG_LEVEL=info
NUXT_PUBLIC_ENABLE_AUTH=true
```

**IMPORTANT**: `.env.prod` uses placeholder variables that MUST be set at deployment time:
```bash
export NUXT_API_SECRET="your-production-secret"
export SAP_INTERNAL_SECRET="your-internal-secret"
export SBO9_API_SECRET="your-sbo9-secret"
export REDIS_URL="redis://prod-redis-host:6379"
export SSL_DOMAIN="apptaller.autovidrios.cl"
```

### SSL Certificates

The container expects Let's Encrypt certificates at:
```
/etc/letsencrypt/live/{SSL_DOMAIN}/
├── fullchain.pem  (public certificate + chain)
└── privkey.pem    (private key)
```

**Entrypoint validates** on startup:
- ✅ Directory exists
- ✅ Both files present
- ✅ Creates symlinks → `/etc/nginx/certs/`
- ✅ Shows expiry date

If validation fails, container exits with error (prevents deployment with expired/missing certs).

---

## Dockerfile Stages

### 1. Base (`FROM node:20-alpine`)
Common dependencies:
- Node.js + npm
- Nginx + OpenSSL
- Timezone utilities

### 2. Development
- **No build** (bind mount code instead)
- Installs full dependencies (`npm install`)
- Runs `npm run dev` with Nuxt dev server
- Exposes: 80, 443, 24678 (HMR)

### 3. Builder
- **Installs** dependencies (`npm ci --frozen-lockfile`)
- **Builds** for production (`npm run build` → `.output/`)
- Copies to next stage (layer caching)

### 4. Production
- **Lightweight**: Only `.output/` + `node_modules`
- Runs `node .output/server/index.mjs`
- Exposes: 80, 443 (no HMR)
- Non-root user (`node:node`)

---

## Nginx Configuration

### Ports
- **80** → 301 redirect to HTTPS
- **443** → SSL/TLS, reverse proxy to Node.js:3000

### Security Headers
```
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

### Upstream
- **Target**: `http://127.0.0.1:3000` (localhost Nuxt)
- **Keep-alive**: 8 connections
- **Timeouts**: 60s (connect/send/read)

### WebSocket Support
- **/_nuxt/** — Asset delivery + HMR
- **/__vite_hmr** — Vite hot module replacement (dev)

---

## Docker Compose Structure

### YAML Anchors (Reusable Config)

```yaml
x-common-env: &common-env
  DEPLOYED_BY: Zinkro
  TZ: America/Santiago
  SSL_DOMAIN: apptaller.autovidrios.cl

x-common-healthcheck: &common-healthcheck
  test: [ "CMD", "curl", "-fk", "https://localhost/api/health" ]
  interval: 30s
  timeout: 10s
```

### Profiles

**Development** (`--profile dev`):
- `apptaller_dev_svc` → 172.18.0.20 (port 63443)
- `redis_dev` → 172.18.0.21

**Production** (`--profile prod`):
- `apptaller_prod_svc` → 172.18.0.10 (ports 80/443)

### Network

- **External network**: `app-network` (name: `container-net`)
- **Requires pre-creation**: `docker network create container-net --driver bridge`
- **Static IPs**: Allows coordination with sbo9dataapi (172.18.0.5 prod, 172.18.0.15 dev)

---

## Entrypoint Script

`docker/docker-entrypoint.sh` orchestrates:

1. **Validate SSL** certificates (Let's Encrypt)
   - Check directory + files exist
   - Create symlinks to `/etc/nginx/certs/`
   - Show expiry date
   - FATAL if missing in production

2. **Start Nginx** (background)
   - Reverse proxy on 80/443
   - SSL termination

3. **Start Node.js** (foreground)
   - Dev: `npm run dev` (watch mode)
   - Prod: `node .output/server/index.mjs`

---

## Logging

All containers use **JSON logging** with rotation:

```yaml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

**View logs**:
```bash
# Dev
docker logs -f apptaller_dev

# Prod
docker logs -f apptaller_prod

# Last 100 lines
docker logs --tail 100 apptaller_prod
```

---

## Healthcheck

Container health monitored via:

```bash
curl -fk https://localhost/api/health
```

- **Interval**: 30s
- **Timeout**: 10s
- **Retries**: 3
- **Start period**: 40s (grace period after container start)

**Check status**:
```bash
docker ps --filter "name=apptaller" --format "table {{.Names}}\t{{.Status}}"
```

---

## Common Tasks

### Build Images

```bash
# Dev
docker compose --profile dev build

# Prod
docker compose --profile prod build
```

### Stop All

```bash
# Dev
docker compose --profile dev down

# Prod
docker compose --profile prod down -v  # Also remove volumes
```

### Shell Access

```bash
# Dev
docker exec -it apptaller_dev sh

# Prod
docker exec -it apptaller_prod sh
```

### View Environment

```bash
docker exec apptaller_dev sh -c 'echo $REDIS_URL'
```

### Rebuild Without Cache

```bash
docker compose --profile dev build --no-cache
```

---

## Troubleshooting

### Nginx won't start (SSL certificates missing)

```
❌ ERROR: Directorio de certificados no encontrado: /etc/letsencrypt/live/apptaller.autovidrios.cl
```

**Solution**:
1. Ensure Let's Encrypt certs exist at `/etc/letsencrypt/live/{SSL_DOMAIN}/`
2. Set `SSL_DOMAIN` env var correctly
3. Check volume mount in docker-compose.yml

### Redis connection refused

```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solution**:
- Ensure `redis_dev` service is running: `docker compose --profile dev up`
- Check `REDIS_URL` in `.env.dev` is `redis://redis:6379` (not localhost)

### Port already in use

```
Error: bind: address already in use
```

**Solution**:
- Dev ports: 63000 (HTTP), 63443 (HTTPS), 63678 (HMR)
- Prod ports: 80 (HTTP), 443 (HTTPS)
- Check: `lsof -i :63443` or change port mapping in docker-compose.yml

### HMR not working (dev only)

- Ensure port 63678 is accessible
- Check WebSocket proxy in nginx.conf (`/__vite_hmr`)
- Verify `NUXT_HOST=0.0.0.0` in `.env.dev`

---

## References

- **Dockerfile**: Multi-stage pattern for Nuxt + Nginx
- **Entrypoint**: Orchestrates Nginx + Node.js startup
- **Nginx config**: Reverse proxy + SSL/TLS + WebSocket support
- **docker-compose**: YAML anchors, profiles, resource limits
- **Based on**: sbo9v2 enterprise Docker deployment (proven in production)

---

**Created**: 2026-05-06  
**Updated**: 2026-05-06  
**Consistency**: Matches sbo9v2 Docker pattern for maintainability
