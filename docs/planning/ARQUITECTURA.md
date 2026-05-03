# Arquitectura: appTallerNuxt (Nuxt 4 + Vuetify 4 + Docker)

**Documento**: ARQUITECTURA.md  
**Fecha**: 2026-05-03  
**Estado**: 📐 DECISIONES ARQUITECTÓNICAS  

---

## 1. Decisiones Clave

### 1.1 Framework: Nuxt 4.4 (NO Vue 3.5 raw)

**Decisión**: Usar Nuxt 4.4 como meta-framework

**Alternativa Considerada**: Vue 3.5 + vite + vue-router (SPA puro)

**Por qué Nuxt 4.4 gana**:
1. **Proxy Middleware (`server/api/*`)** → Encubrir sbo9dataapi, validar auth, cachear
2. **SSR (Server-Side Rendering)** → Mejor SEO (si se requiere en futuro), mejor performance inicial
3. **Auto-routing** → `pages/` → rutas automáticas (Ingreso, Control, Entrega)
4. **Nitro** → API routes + middleware embebido (no necesita servidor aparte)
5. **Developer Experience** → Hot Module Replacement, auto-imports, conventions claras

**Tradeoff**:
- Bundle ~50KB más grande (no es crítico)
- Curva de aprendizaje (pero equipo viene de CI3, Nuxt es un paso natural)
- Opiniones del framework (pero beneficio de consistencia)

**Decisión tomada**: ✅ NUXT 4.4

---

### 1.2 UI Framework: Vuetify 4 (NO Tailwind)

**Decisión**: Usar Vuetify 4 como componente library

**Alternativa Considerada**: Tailwind CSS + Headless UI

**Por qué Vuetify 4 gana**:
1. **Mobile Responsivity** → Material Design 3 built-in (app priority: mobile-first)
2. **Bundle Optimizado** → v4 es 50% más pequeño que v3 (~600KB vs 1.2MB)
3. **Componentes Listos** → Grid, dialogs, inputs, buttons (no reinventar)
4. **Breakpoints** → Sistema de grid responsivo `xs/sm/md/lg/xl` (automático)
5. **Touch-friendly** → Componentes optimizados para tap (mínimo 44px, padding correcto)

**Tradeoff**:
- "Material Design opinion" (pero es beneficio, no sacrificio)
- Menos customización pixel-perfect (pero suficiente para appTaller)

**Decisión tomada**: ✅ VUETIFY 4

---

### 1.3 API Integration: Proxy Middleware en Nuxt

**Decisión**: Todas las llamadas a sbo9dataapi van través de `server/api/*` proxy

**Arquitectura**:
```
Browser → /api/sbo9/* (same-origin) → Nuxt middleware → sbo9dataapi
```

**Beneficios**:
| Aspecto | Beneficio |
|---------|-----------|
| **Seguridad** | URL sbo9dataapi no expuesta en DevTools |
| **Auth** | Validar JWT/cookie ANTES de acceder backend |
| **Caching** | Respuestas cacheadas (Redis/memory) |
| **Rate Limiting** | Proteger DDoS por usuario |
| **Auditoría** | Log user + timestamp + endpoint + status |
| **Transformación** | Adaptar respuesta sbo9dataapi si necesario |

**Ejemplo proxy endpoint**:
```typescript
// server/api/sbo9/documents/[objType]/[docEntry].get.ts

export default defineEventHandler(async (event) => {
  // 1. Auth
  const token = getCookie(event, 'auth_token')
  if (!token || !validateToken(token)) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }
  
  // 2. Permisos
  const user = await getUserFromToken(token)
  const { objType, docEntry } = getRouterParams(event)
  
  // 3. Cache check
  const cached = await redis.get(`doc:${objType}:${docEntry}`)
  if (cached) return { data: JSON.parse(cached), cached: true }
  
  // 4. Llamar sbo9dataapi
  const response = await $fetch(
    `https://sbo9dataapi.autovidrios.cl/api/v2/documents/${objType}/${docEntry}`,
    {
      headers: {
        'X-Internal-Secret': process.env.NUXT_API_SECRET,
        'Content-Type': 'application/json'
      }
    }
  )
  
  // 5. Cachear 5 min
  await redis.setex(`doc:${objType}:${docEntry}`, 300, JSON.stringify(response.data))
  
  // 6. Log
  console.log(`[API] ${user.id} accessed document ${objType}/${docEntry}`)
  
  return { data: response.data, cached: false }
})
```

**Decisión tomada**: ✅ PROXY MIDDLEWARE

---

### 1.4 Containerización: Docker Multi-Stage

**Decisión**: Multi-stage Dockerfile (base → dev/builder → prod)

**Razón**:
1. **Dev image**: ~500MB (contiene código fuente, node_modules, HMR WebSocket)
2. **Prod image**: ~150MB (solo compilado, optimizado)
3. **Build reutiliza**: base → builder (genera .output/) → prod (copia .output/)

**Stages**:
```dockerfile
# base: Node 24 + Nginx + OpenSSL (común)
# development: base + volumen montado + HMR WebSocket
# builder: base + yarn install + yarn nuxi build (temporal)
# production: base + .output/ (final, ligero)
```

**Decisión tomada**: ✅ MULTI-STAGE

---

### 1.5 SSL/TLS: Let's Encrypt + Hard-Fail Validation

**Decisión**: Certificados SSL obligatorios incluso en desarrollo

**Razón**:
1. APIs modernas requieren HTTPS
2. SameSite cookies necesitan HTTPS
3. Evita sorpresas dev ≠ prod
4. Hard-fail en entrypoint garantiza setup correcto

**Setup**:
```bash
# Host (una sola vez)
sudo certbot certonly --standalone -d apptaller.local
# Genera /etc/letsencrypt/live/apptaller.local/

# Docker monta read-only
volumes:
  - /etc/letsencrypt:/etc/letsencrypt:ro

# Entrypoint valida al arrancar
validate_ssl_certificates() {
  if [ ! -f /etc/letsencrypt/live/apptaller.local/fullchain.pem ]; then
    echo "❌ FATAL: SSL certificates required"
    exit 1  # Hard-fail
  fi
}
```

**Decisión tomada**: ✅ SSL OBLIGATORIO + HARD-FAIL

---

### 1.6 Nginx: Reverse Proxy + SSL Termination

**Decisión**: Nginx como reverse proxy, no directamente exponer Nuxt

**Razón**:
1. SSL termination (Nginx desencripta HTTPS, proxea HTTP internamente)
2. Compression (gzip)
3. Security headers (HSTS, X-Frame-Options, etc.)
4. WebSocket support (Vite HMR en desarrollo)

**Configuración**:
```nginx
# HTTP → HTTPS redirect
server {
  listen 80;
  location / {
    return 301 https://$host$request_uri;
  }
}

# HTTPS + reverse proxy
server {
  listen 443 ssl http2;
  ssl_certificate /etc/nginx/certs/fullchain.pem;
  ssl_certificate_key /etc/nginx/certs/privkey.pem;
  
  # Proxy to Nuxt on localhost:3000
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    # ... más headers
  }
  
  # WebSocket HMR (desarrollo)
  location /__vite_hmr {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

**Decisión tomada**: ✅ NGINX REVERSE PROXY

---

## 2. Diagrama: Arquitectura General

```
┌─────────────────────────────────────────────────────────────┐
│ DEV MACHINE (Host)                                          │
│                                                             │
│  Port 64080 (HTTP) ──────────────┐                          │
│  Port 64443 (HTTPS) ────────┐    │                          │
│  Port 64678 (Vite HMR) ─┐   │    │                          │
│                         │   │    │                          │
└─────────────────────────┼───┼────┼──────────────────────────┘
                          │   │    │
                   ┌──────┘   │    └──────┐
                   │          │           │
┌──────────────────┴─────┬────┴───┬───────┴────────────────────┐
│ Docker Container: apptaller_dev                              │
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Nginx (port 80, 443)                                    │ │
│  │ ├─ HTTP (80) → HTTPS redirect                           │ │
│  │ ├─ HTTPS (443):                                         │ │
│  │ │  ├─ Reverse proxy → localhost:3000 (Nuxt)             │ │
│  │ │  ├─ WebSocket /__vite_hmr → 3000:3000                 │ │
│  │ │  └─ SSL certs: /etc/nginx/certs/ (symlink)            │ │
│  │ └─ Gzip compression, Security headers                   │ │
│  └─────────────────────────────────────────────────────────┘ │
│                           ▲                                  │
│                           │ (reverse proxy)                  │
│                           ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Nuxt 4 + Vite (port 3000)                               │ │
│  │ ├─ Hot Module Replacement (Vite WebSocket 24678)        │ │
│  │ ├─ SSR + API routes (Nitro)                             │ │
│  │ ├─ Middleware: auth, logging, rate-limit                │ │
│  │ └─ Volume: ./app (live sync)                            │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
              │
              │ (llamadas a proxy)
              ▼
┌──────────────────────────────────────────────────────────────┐
│ sbo9dataapi (External: https://sbo9dataapi.autovidrios.cl)   │
│                                                              │
│ ├─ Documents, Items, Partners, Dispatches API                │
│ ├─ Response: v2 format (data, timestamp, message)            │
│ └─ Backend: PHP CodeIgniter → SQL Server (SAP B1)            │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Diagrama: Data Flow (Workflow Ingreso)

```
┌─────────────┐
│ Technician  │ (Browser)
│ rellena     │
│ formulario  │
│ 40+ campos  │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────┐
│ Vuetify 4 Form              │
│ + FormKit validation        │
│ + vue-signature-pad (3 sigs)│
└──────┬──────────────────────┘
       │ (validación cliente OK)
       ▼
┌───────────────────────────────────────────────┐
│ $fetch('/api/ingreso', {                      │
│   method: 'POST',                             │
│   body: {                                     │
│     ...formularioData,                        │
│     firmaCarroceria: signaturePad1.toDataURL()│
│     ...más campos                             │
│   }                                           │
│ })                                            │
└──────┬────────────────────────────────────────┘
       │ (same-origin call, no CORS problem)
       ▼
┌─────────────────────────────────────────────┐
│ server/api/ingreso.post.ts (Proxy)          │
│                                             │
│ 1. getCookie('auth_token')                  │
│    → validateToken(token)                   │
│    → if (!valid) throw 401                  │
│                                             │
│ 2. getRouterParams(event) → callID          │
│                                             │
│ 3. redis.get(`ingreso:${callID}`)           │
│    → if cached: return cached               │
│                                             │
│ 4. $fetch sbo9dataapi:                      │
│    POST https://sbo9dataapi.../api/v2/...   │
│    headers: {                               │
│      'X-Internal-Secret': process.env...    │
│      'Content-Type': 'application/json'     │
│    }                                        │
│    body: formularioData                     │
│                                             │
│ 5. redis.setex(key, 300, response)          │
│                                             │
│ 6. console.log(`[API] user ${user.id}...`)  │
│                                             │
│ 7. return { data, cached: false }           │
└──────┬──────────────────────────────────────┘
       │ (backend-to-backend, seguro)
       ▼
┌────────────────────────────────────────────┐
│ sbo9dataapi (PHP Backend)                  │
│ POST /api/v2/sapServiceCall/{id}/adjuntos  │
│                                            │
│ 1. Recibe formularioData                   │
│ 2. Valida datos con SAP B1 API             │
│ 3. Guarda adjuntos                         │
│ 4. Notifica workflow en SAP                │
│ 5. Retorna: {                              │
│     data: { docEntry, status, ... },       │
│     timestamp: "2026-05-03T...",           │
│     message: "ok"                          │
│    }                                       │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────┐
│ SAP Business One (SQL Server)          │
│                                        │
│ Persiste datos:                        │
│ - Documento SAP                        │
│ - Adjuntos                             │
│ - Notificaciones                       │
└────────────────────────────────────────┘
```

---

## 4. State Management: Pinia

**Decisión**: Usar Pinia (no Vuex, no Context API)

**Por qué**:
1. Modular → stores/ingreso.ts, stores/control.ts, etc.
2. Reactive → Vue 3 reactivity built-in
3. Simple → menos boilerplate que Vuex
4. TypeScript-first → types automáticos

**Estructura**:
```typescript
// stores/ingreso.ts
export const useIngresoStore = defineStore('ingreso', () => {
  // State
  const formData = ref({
    patente: '',
    clienteNombre: '',
    ...más campos
  })
  
  // Computed
  const isFormValid = computed(() => {
    return formData.value.patente && formData.value.clienteNombre
  })
  
  // Actions
  const submitForm = async (data) => {
    const response = await $fetch('/api/ingreso', {
      method: 'POST',
      body: data
    })
    return response
  }
  
  return { formData, isFormValid, submitForm }
})

// Component usage
<script setup>
const ingresoStore = useIngresoStore()
const submit = async () => {
  await ingresoStore.submitForm(ingresoStore.formData)
}
</script>
```

**Decisión tomada**: ✅ PINIA

---

## 5. Testing Strategy

### Unit Tests (Vitest)
- Composables: `useIngreso.ts`, `useControl.ts`, `useEntrega.ts`
- Utils: validadores, formateadores

### Integration Tests
- API proxy endpoints (con mock sbo9dataapi)
- Middleware: auth, rate-limiting, logging

### E2E Tests (Playwright)
- Workflow completo Ingreso (form → validate → submit → PDF)
- Workflow completo Control (inspect → sign → submit)
- Workflow completo Entrega (verify → sign → submit)

### Performance Tests
- Lighthouse: mobile 85+, desktop 90+
- Bundle size < 600KB (gzip)
- Load test: 50 usuarios → 95th percentile < 2s

### Mobile Tests
- Real devices o BrowserStack
- Breakpoints: 360px (mobile chico), 512px (mobile grande), 768px (tablet), 1024px (desktop)

**Decisión tomada**: ✅ VITEST + PLAYWRIGHT

---

## 6. Deployment: Blue-Green

**Estrategia**:
```
Current (Prod):  appTaller-nuxt4:v1.0 (sbo9v2_prod_svc)
Nuevo (Staging): appTaller-nuxt4:v1.1 (sbo9v2_staging_svc)

Validación:
├─ Health checks OK
├─ API proxy OK
├─ Workflows OK
└─ Performance OK

Cutover:
├─ Load balancer (Nginx) → switch a v1.1
├─ Monitor por 30 min
└─ Si todo bien: v1.0 como rollback, v1.1 → prod

Rollback (si falla):
└─ Load balancer → switch a v1.0
```

**Decisión tomada**: ✅ BLUE-GREEN DEPLOYMENT

---

## 7. Comparativa: Decisiones vs Alternativas

| Componente | Elegida | Alternativa | Razón |
|-----------|---------|------------|--------|
| **Framework** | Nuxt 4.4 | Vue 3.5 raw | Proxy middleware + SSR |
| **UI** | Vuetify 4 | Tailwind | Mobile responsivity |
| **State Mgmt** | Pinia | Vuex | Modular + simple |
| **API Client** | $fetch (Nitro) | Axios | Built-in, SSR-safe |
| **Testing** | Vitest | Jest | Vite-native, faster |
| **E2E** | Playwright | Cypress | Modern, fast, cross-browser |
| **Containerización** | Docker multi-stage | Single stage | Prod image 3x menor |
| **SSL** | Let's Encrypt | Self-signed | Producción-grade, auto-renew |
| **Reverse Proxy** | Nginx | None | Compression, security headers |

---

## 8. Performance Checklist

- [ ] Bundle size < 600KB (gzip)
- [ ] Lighthouse mobile 85+
- [ ] Lighthouse desktop 90+
- [ ] 95th percentile response < 2s
- [ ] First Contentful Paint < 1.5s
- [ ] Cumulative Layout Shift < 0.1
- [ ] Time to Interactive < 3.5s
- [ ] Image optimization (WebP, lazy load)
- [ ] CSS tree-shaking (Vuetify)
- [ ] Code splitting (route lazy loading)

---

## 9. Security Checklist

- [ ] JWT/cookie auth validación en proxy
- [ ] X-Internal-Secret header en sbo9dataapi calls
- [ ] Rate limiting per user
- [ ] SQL injection prevention (use parameterized queries)
- [ ] XSS prevention (Vue auto-escapes, CSP headers)
- [ ] CSRF prevention (SameSite cookies)
- [ ] HTTPS only (no HTTP except 80→443 redirect)
- [ ] Security headers: HSTS, X-Frame-Options, X-Content-Type-Options
- [ ] Certificado SSL válido + renewal automático
- [ ] No hardcodear secrets (use .env.local + .gitignore)

---

## 10. Referencias

- **Nuxt 4 Docs**: https://nuxt.com/docs
- **Vuetify 4 Docs**: https://vuetifyjs.com/
- **Docker Multi-Stage**: https://docs.docker.com/build/building/multi-stage/
- **Nginx Proxy**: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- **Let's Encrypt**: https://letsencrypt.org/
- **Playwright Testing**: https://playwright.dev/

---

**Documento creado**: 2026-05-03  
**Próxima revisión**: Después de sdd-design completado

