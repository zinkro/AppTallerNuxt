# Phase 1 SETUP - Quick Start Guide

## What's Ready Now

✅ Nuxt 4.4 application scaffolding  
✅ Docker multi-stage builds (dev + prod)  
✅ Nginx reverse proxy with SSL/TLS  
✅ Health check endpoints  
✅ sbo9 proxy middleware skeleton  
✅ Page stubs (ingreso, control, entrega)  

## Development (Local)

### First Time Setup

```bash
cd /home/zinkro/Coding/AppTallerNuxt

# Install dependencies
npm install

# Create dev environment
cp .env.example .env.local

# Start dev server with HMR
npm run dev
```

Then open http://localhost:3000 (note: HMR enabled, hot-reload on file changes)

### Running Tests

```bash
# All tests
npm run test

# Watch mode (useful during development)
npm run test -- --watch

# Coverage report
npm run test:coverage
```

### Code Quality

```bash
# Lint
npm run lint

# Format
npm run format

# Type check
npm run type-check
```

## Docker (Production-like)

### Development Environment (with HMR + Redis)

```bash
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Logs
docker-compose logs -f app

# Access
open https://localhost/  # (ignore SSL warning, self-signed cert)

# Health check
curl -k https://localhost/api/health

# Stop
docker-compose down
```

### Production Environment

```bash
docker-compose up -d

# Verify
curl -k https://localhost/api/health

# Logs
docker-compose logs app

# Stop
docker-compose down
```

## Health Checks

### Application Health
```bash
curl -k https://localhost/api/health
# Response: {"status":"ok","app":"AppTallerNuxt",...}
```

### Readiness Probe (Kubernetes-ready)
```bash
curl -k https://localhost/api/ready
# Response: {"ready":true,"app":"healthy",...}
```

### Proxy Middleware (Auth Stub)

Without token:
```bash
curl -k https://localhost/api/sbo9/documents/1/100
# Response: 401 Unauthorized (auth implementation: Phase 3)
```

With token:
```bash
curl -k https://localhost/api/sbo9/documents/1/100 -H "Cookie: auth_token=test"
# Response: 200 with stub data (real implementation: Phase 3)
```

## File Structure (Phase 1)

```
AppTallerNuxt/
├── Dockerfile                          ← Multi-stage: builder → prod/dev
├── docker-compose.yml                  ← Prod config
├── docker-compose.dev.yml              ← Dev overrides + redis
├── docker/
│   ├── nginx.conf                      ← Reverse proxy + SSL/TLS
│   └── certs/
│       ├── cert.pem                    ← Self-signed (dev)
│       └── key.pem
├── .env.example                        ← Config template
├── .env.local                          ← Dev values (gitignored)
├── server/
│   ├── api/
│   │   ├── health.get.ts              ← Health endpoint
│   │   ├── ready.get.ts               ← Readiness endpoint
│   │   └── sbo9/
│   │       ├── _middleware.ts         ← Auth + logging stubs
│   │       └── documents/
│   │           └── [objType]/
│   │               └── [docEntry].get.ts  ← Documents stub
│   └── middleware/
│       └── logging.ts                 ← Request logging (Phase 3)
├── pages/
│   ├── index.vue                       ← Landing page
│   ├── ingreso.vue                     ← Intake stub (Phase 2)
│   ├── control.vue                     ← Inspection stub (Phase 2)
│   └── entrega.vue                     ← Delivery stub (Phase 2)
├── nuxt.config.ts                      ← Nuxt config + aliases
├── vitest.config.ts                    ← Test config
├── eslint.config.mjs                   ← Linting rules
├── .prettierrc.json                    ← Formatting rules
├── package.json                        ← Dependencies + scripts
└── README.md                           ← (updated with Phase 1 summary)
```

## Next Phase (Phase 2: FORMULARIOS)

### Goals
- Implement Ingreso form (39 fields, signature pads)
- Implement Control form (25-30 fields)
- Implement Entrega form (28 fields)
- Create custom `<DiagramPad>` component for carrocería/parabrisas signatures
- Form validation with FormKit + vee-validate

### Estimated Duration
3-4 weeks

## Troubleshooting

### `npm run dev` fails to start
```bash
# Clear Nuxt cache
rm -rf .nuxt .output node_modules

# Reinstall
npm install

# Try again
npm run dev
```

### Docker build fails
```bash
# Check NODE_ENV
echo $NODE_ENV

# Force clean build
docker build --no-cache -f Dockerfile --target prod -t apptaller-nuxt:latest .
```

### SSL certificate warning in browser
This is expected in development (self-signed cert). In production, Let's Encrypt will be used.

### Middleware returns 401 but I added auth_token cookie
Verify cookie is actually being sent:
```bash
curl -v -k https://localhost/api/sbo9/documents/1/100 -H "Cookie: auth_token=test"
# Look for: > Cookie: auth_token=test
```

## Success Criteria (Phase 1 Complete)

✅ Local development works (`npm run dev`)  
✅ Docker builds complete (both prod + dev)  
✅ Health endpoints respond  
✅ Auth middleware rejects/accepts correctly  
✅ All tests pass (91 tests)  
✅ No TypeScript errors  
✅ ESLint + Prettier pass  
✅ nginx SSL/TLS working  

**Status**: Phase 1 ✅ COMPLETE. Ready for Phase 2: FORMULARIOS.
