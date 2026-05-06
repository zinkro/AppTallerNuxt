# Skill Registry - AppTallerNuxt

**Project**: AppTallerNuxt  
**Updated**: 2026-05-05  
**Phase**: 5 (Authentication & User Management)  
**Mode**: Hybrid (engram + openspec)

## Available Skills

### SDD Lifecycle
| Skill | Trigger | Purpose | Status |
|-------|---------|---------|--------|
| `sdd-init` | Initialize project | ✅ Completed (Phase 4) | Done |
| `sdd-propose` | Create change proposal | → Phase 4 component breakdown | Next |
| `sdd-spec` | Write specifications | → Per component/feature | Next |
| `sdd-design` | Technical design | → After proposal | Next |
| `sdd-tasks` | Task breakdown | → Before implementation | Next |
| `sdd-apply` | Implementation | → Execute tasks | Next |
| `sdd-verify` | Validation | → After apply | Next |
| `sdd-archive` | Close change | → Final archival | Next |

### Framework-Specific Skills
| Skill | Trigger | Purpose |
|-------|---------|---------|
| `go-testing` | Go tests, Bubbletea TUI | Not applicable (Nuxt project) |
| `asterisk18` | Asterisk 18 PBX | Not applicable |
| `routeros` | MikroTik RouterOS | Not applicable |

### Git & GitHub Skills
| Skill | Trigger | Purpose |
|-------|---------|---------|
| `branch-pr` | Creating PR | Use when: `/sdd-apply` → `sdd-verify` → ready for PR |
| `issue-creation` | GitHub issues | Use for: bug reports, feature requests |

### Code Review Skills
| Skill | Trigger | Purpose |
|-------|---------|---------|
| `judgment-day` | Adversarial review | Use for: high-risk changes, architectural decisions |

### Documentation Skills
| Skill | Trigger | Purpose |
|-------|---------|---------|
| `markdown-tables` | Creating/formatting Markdown tables | Use for: documentation, README, executive summaries |

## Compact Rules (Auto-injected into sub-agents)

### Vue 3 / Nuxt 4 Conventions
```
- Use `<script setup lang="ts">` for components
- Props: use `withDefaults(defineProps<T>())` for type safety
- Imports: prefer auto-imports via nuxt.config.ts
- State: use Pinia stores (composition API), NO options API
- Reactive forms: use FormKit + vee-validate (not plain forms)
- Async: prefer `useAsyncData` / `useFetch` (not raw fetch)
- Styles: prefer Vuetify 4 classes + Tailwind, NO scoped CSS hacks
```

### Vuetify 4 / Material Design 3
```
- Use component library: v-card, v-btn, v-text-field, v-select, v-dialog
- Grid: use v-row / v-col with breakpoints (xs, sm, md, lg, xl)
- Mobile-first: start at 360px, test at 512px, 768px, 1024px
- Accessibility: use aria-* attributes, semantic HTML
- Icons: use @mdi/js icons, not custom SVGs (unless brand-specific)
```

### Docker / Containerization
```
- Multi-stage Dockerfile: builder stage → runtime stage
- Dev profile: enable HMR (hot module replacement), bind mounts
- Prod profile: optimized build, health checks, resource limits
- Nginx: reverse proxy (port 80/443), SSL/TLS termination
- Environment: use .env, .env.local (never commit secrets)
```

### API Integration (Proxy Pattern)
```
- Proxy endpoints: `server/api/sbo9/*` (NOT direct fetch to external API)
- Auth: validate JWT/cookie BEFORE calling sbo9dataapi
- Caching: use Redis (if available) or in-memory cache
- Rate limiting: per-user rate limit (prevent abuse)
- Audit logging: log user + endpoint + timestamp + status_code
- Error handling: transform sbo9dataapi errors into user-friendly messages
```

### Testing (Vitest + Playwright)
```
- Unit: test utilities, stores, composables (vitest)
- Integration: test components + API calls (@nuxt/test-utils)
- E2E: test workflows end-to-end (playwright)
- Coverage target: 80%+ for critical paths
- Strict TDD: write tests FIRST, then implementation
```

### Git Conventions
```
- Commits: conventional format (feat:, fix:, refactor:, test:, docs:, chore:)
- Branches: feature/{name}, fix/{issue}, release/{version}
- PRs: squash-and-merge to main (keep history clean)
- No force-push to main (ever)
```

### Markdown Table Formatting
```
- Separators: N columns + 1 pipes (e.g., 3 cols = 4 pipes: |---|---|---|---|)
- Width: max 52 characters per column (truncate/abbreviate if needed)
- Alignment: auto-adjust separator width to match header content
- Multiline: do NOT use <br> or newlines; reformat or split into separate columns
- Visual: ensure all rows have same column count; validate pipe alignment
- Best practices: use emojis for status, abbreviate long names, right-align numbers
```

## Compact Rules End

---

## Project Context

**Stack**: Nuxt 4.4 + Vue 3.5 + Vuetify 4 + Docker + sbo9dataapi  
**Phase**: 5 Authentication & User Management (Phase 4 Frontend & Phase 3 Backend complete)  
**Persistence**: Hybrid (openspec + engram)  
**Strict TDD**: ✅ Enabled (933 tests, 0 regressions)
**Testing Runner**: Vitest (unit) + @vue/test-utils (integration) + Playwright (E2E)  
**Backend Status**: ✅ Production-ready (4-form workflow, B1 integration, circuit breaker, audit logging)
**Frontend Status**: ✅ Production-ready (4 pages, composables, dashboard, validation, sequencing)

## Phase 5 Focus

- JWT authentication (token generation, validation, refresh)
- Role-based access control (RBAC) — technician, supervisor, admin
- User provisioning & profile management
- Session management (token expiry, revocation, refresh token rotation)
- Multi-factor authentication (MFA) optional / phased
- Audit trail for authentication events
- Integration with Phase 4 forms (user context, permission checks)

**Next**: `/sdd-explore authentication-architecture` or `/sdd-new apptallernuxt-phase5-authentication`
