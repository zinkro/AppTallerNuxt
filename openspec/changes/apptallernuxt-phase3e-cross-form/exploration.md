# Exploration: Phase 3.E — Cross-Form Integration

## Current State

### Draft Key Pattern
All 4 forms use: `draft:{FORM}:{callId}:{DEFAULT_USER}` where `DEFAULT_USER = 'default-user'` (hardcoded constant).

**Important finding**: The comment in `redisClient.ts` (line 9) already documents the intended pattern as `draft:{form}:{callId}:{userId}` — the code matches this intent. The `DEFAULT_USER` constant is the current placeholder. There is NO migration problem: every `draft.get.ts` and `draft.post.ts` already uses `:${DEFAULT_USER}` suffix. We only need to replace the hardcoded constant with a real userId source.

### redisClient.ts
- `saveDraft(key, data, ttlSeconds?)` — generic key-based, no userId knowledge
- `loadDraft(key)` — generic
- `deleteDraft(key)` — generic
- The client is key-agnostic. Key composition happens in each endpoint. ✅ No changes needed to redisClient itself.

### sbo9Client.ts
- `getServiceCall(callId)` — fetches ServiceCall from B1
- `uploadAttachment(callId, buf, type)` — uploads file to B1
- `notifyEmail(callId, data)` — sends email via B1
- No `listServiceCalls()` method exists. Dashboard needs a new method. 

### Form Endpoints (current state)
Each form has: `draft.get.ts`, `draft.post.ts`, `submit.post.ts`

| Form | draft.get | draft.post | submit.post | Tests |
|------|-----------|------------|-------------|-------|
| INGRESO | ✅ real | ✅ real | ✅ real | ✅ 3 files |
| CONTROL | ✅ real | stub? | ✅ real (multipart) | ❌ none |
| ENTREGA | ✅ real | stub? | ✅ real (multipart) | ❌ none |
| CIERRE | ✅ real | stub? | ✅ real (JSON) | ❌ none |

**Note**: Only INGRESO has tests. CONTROL, ENTREGA, CIERRE endpoints exist but have no tests.

### Cross-Form Data — Current behavior
- Each `draft.get.ts` fetches from B1 independently (no cross-form pre-fill)
- No mechanism to know if a prior form was submitted
- No shared state store between forms

### Submission State Detection
Currently there is NO way to know if INGRESO was submitted for a given callId. Options:
1. Query B1 for attachments (`listAttachments(callId)`) — doesn't exist in sbo9Client
2. Store submission markers in Redis: `submitted:{FORM}:{callId}:{userId}` 
3. Check B1 ServiceCall status field

## Affected Areas

- `server/utils/redisClient.ts` — add `listKeys(pattern)` for dashboard scan; add `setFlag/getFlag` for submission state
- `server/utils/sbo9Client.ts` — add `listServiceCalls(userId?)` for dashboard query; add `getAttachments(callId)` for submitted-state detection
- `server/api/sbo9/ingreso/draft.get.ts` — add userId extraction
- `server/api/sbo9/ingreso/draft.post.ts` — add userId extraction
- `server/api/sbo9/ingreso/submit.post.ts` — add userId extraction + write submission marker
- `server/api/sbo9/control/draft.get.ts` — userId + cross-form pre-fill from INGRESO data
- `server/api/sbo9/control/draft.post.ts` — userId extraction
- `server/api/sbo9/control/submit.post.ts` — userId + submission marker + sequencing check
- `server/api/sbo9/entrega/draft.get.ts` — userId + pre-fill from CONTROL
- `server/api/sbo9/entrega/draft.post.ts` — userId extraction
- `server/api/sbo9/entrega/submit.post.ts` — userId + submission marker + sequencing check
- `server/api/sbo9/cierre/draft.get.ts` — userId + pre-fill from ENTREGA
- `server/api/sbo9/cierre/draft.post.ts` — userId extraction
- `server/api/sbo9/cierre/submit.post.ts` — userId + sequencing check
- `server/api/sbo9/dashboard.get.ts` — NEW: dashboard endpoint
- `server/utils/formSequencer.ts` — NEW: state machine for form sequencing
- `server/utils/crossFormPrefill.ts` — NEW: cross-form data mapping logic

## Design Decisions

### D1: userId Source — Recommendation: Query Parameter (Option B)

| Option | Pros | Cons |
|--------|------|------|
| A: JWT header | Standard, secure | Requires auth middleware, no auth system yet |
| B: Query param `?userId=` | Simple, testable, explicit | Client must pass it, not secure by itself |
| C: Session cookie | Transparent to client | Requires session store, adds complexity |
| D: Default "default-user" | Zero change | No multi-user isolation |

**Recommended**: Option B (query param) for `draft.get` and `draft.post`; from JSON body for `submit.post`. This is consistent with how `callId` is currently passed. When auth is added later, replace with JWT extraction — single change point.

**Implementation**: Add `extractUserId(event)` helper in `server/utils/helpers/userContext.ts`:
```typescript
export function extractUserId(event: H3Event): string {
  const query = getQuery(event)
  const body = (event as unknown as { _parsedBody?: Record<string,unknown> })._parsedBody
  return String(query.userId ?? body?.userId ?? 'default-user')
}
```

### D2: Backward Compatibility — Not needed

All current keys already end with `:default-user`. If we always pass `userId` and default to `'default-user'`, existing data is intact. No migration layer needed.

### D3: Submission State — Redis markers (preferred over B1 attachment scan)

Store: `submitted:{FORM}:{callId}:{userId}` → `"1"` (string flag, TTL = 30 days)

Rationale:
- B1 attachment scan requires a new API method + network call per form
- Redis is already in use, low latency
- Submission markers can be written atomically with draft deletion
- Downside: markers are lost if Redis is wiped. Mitigation: TTL 30 days, and B1 attachments are the real source of truth for auditing

### D4: Cross-Form Pre-fill — Redis shared snapshot + B1 fallback

When INGRESO is submitted, before deleting draft, write a shared snapshot:
- Key: `shared:{callId}:{userId}` → `{ clientName, clientRut, vehiclePlate, vehicleModel, mileage, insurer, ... }`
- TTL: same as draft (24h)

When CONTROL `draft.get` is called:
1. Check Redis draft (own draft)
2. If no draft → read `shared:{callId}:{userId}` to pre-fill customer/vehicle fields
3. If no shared → fall back to B1

This avoids an explicit cross-form API call and keeps the GET endpoints self-contained.

### D5: Form Sequencing — Inline check in submit endpoints

Add a `canSubmit(form, callId, userId)` async check that reads Redis flags:
```typescript
// formSequencer.ts
const PREREQUISITES: Record<FormType, FormType[]> = {
  INGRESO: [],
  CONTROL: ['INGRESO'],
  ENTREGA: ['INGRESO', 'CONTROL'],
  CIERRE: ['INGRESO', 'CONTROL', 'ENTREGA'],
}

export async function assertCanSubmit(form: FormType, callId: string, userId: string) {
  const prereqs = PREREQUISITES[form]
  for (const prereq of prereqs) {
    const key = `submitted:${prereq}:${callId}:${userId}`
    const flag = await loadDraft(key)
    if (!flag) {
      throw createError({ statusCode: 422, message: `${prereq} must be submitted first` })
    }
  }
}
```

Called at the START of each `submit.post` handler (before B1 calls). This is the cleanest extension point — no new routes, no middleware.

### D6: Dashboard — Single endpoint aggregating B1 + Redis

```
GET /api/sbo9/dashboard?userId={userId}
```

Logic:
1. `listServiceCalls(userId)` from B1 (new sbo9Client method needed)  
2. For each callId, check 4 Redis flags + 4 draft keys
3. Cache result: `dashboard:{userId}` in Redis, TTL 5 minutes

Response shape:
```typescript
interface DashboardEntry {
  callId: string
  serviceType: string
  status: string
  formStatus: {
    INGRESO: 'pending' | 'draft' | 'submitted'
    CONTROL: 'pending' | 'draft' | 'submitted'
    ENTREGA: 'pending' | 'draft' | 'submitted'
    CIERRE: 'pending' | 'draft' | 'submitted'
  }
  progress: '0/4' | '1/4' | '2/4' | '3/4' | '4/4'
  lastModified: string
}
```

## Approaches

### 1. Minimal (recommended for this phase)
- Add userId via query param / body field
- Redis submission markers for sequencing
- Redis shared snapshot for pre-fill
- Single new `listServiceCalls()` in sbo9Client for dashboard
- New files: `formSequencer.ts`, `crossFormPrefill.ts`, `dashboard.get.ts`, `userContext.ts`
- **Pros**: Minimal surface change, testable, reversible
- **Cons**: userId is not authenticated
- **Effort**: Medium

### 2. Full auth integration
- Parse JWT from Authorization header
- Session-based userId
- **Pros**: Real security
- **Cons**: Requires auth system (not in scope)
- **Effort**: High

## Pseudocode

### Multi-user draft key logic
```typescript
// userContext.ts
export function extractUserId(event: H3Event): string {
  const query = getQuery(event)
  return String(query.userId ?? 'default-user')
}

// In draft.get.ts
const userId = extractUserId(event)
const draftKey = `draft:INGRESO:${callId}:${userId}`
```

### Form sequencing validator
```typescript
// formSequencer.ts
export async function assertCanSubmit(form, callId, userId) {
  for (const prereq of PREREQUISITES[form]) {
    const flag = await loadDraft(`submitted:${prereq}:${callId}:${userId}`)
    if (!flag) throw createError({ statusCode: 422, message: `${prereq} must be submitted first` })
  }
}

// After successful submit in submit.post.ts:
await saveDraft(`submitted:${FORM}:${callId}:${userId}`, '1', 30 * 86400)
await saveDraft(`shared:${callId}:${userId}`, sharedSnapshot, 86400)
deleteDraft(`draft:${FORM}:${callId}:${userId}`).catch(...)
```

### Dashboard query logic
```typescript
// dashboard.get.ts
export async function handleDashboard(userId: string) {
  // 1. Check cache
  const cached = await loadDraft(`dashboard:${userId}`)
  if (cached) return cached

  // 2. Get service calls from B1
  const calls = await listServiceCalls(userId)

  // 3. For each call, check form statuses
  const entries = await Promise.all(calls.map(async (call) => {
    const formStatus = await getFormStatuses(call.callId, userId)
    return { ...call, formStatus, progress: countProgress(formStatus) }
  }))

  // 4. Cache result
  await saveDraft(`dashboard:${userId}`, entries, 300) // 5 min TTL

  return entries
}

async function getFormStatuses(callId, userId) {
  const forms = ['INGRESO', 'CONTROL', 'ENTREGA', 'CIERRE']
  const result: Record<string, string> = {}
  for (const form of forms) {
    const submitted = await loadDraft(`submitted:${form}:${callId}:${userId}`)
    if (submitted) { result[form] = 'submitted'; continue }
    const draft = await loadDraft(`draft:${form}:${callId}:${userId}`)
    result[form] = draft ? 'draft' : 'pending'
  }
  return result
}
```

## Test Strategy

### Test Count Estimate: ~38 tests

| Area | Tests | Description |
|------|-------|-------------|
| `userContext.ts` | 4 | userId from query, from body, missing → default, empty → default |
| `formSequencer.ts` | 10 | INGRESO (no prereq), CONTROL needs INGRESO, ENTREGA needs CONTROL+INGRESO, CIERRE needs all 3; each with missing prereq → 422 |
| `crossFormPrefill.ts` | 6 | INGRESO→CONTROL prefill, CONTROL→ENTREGA, ENTREGA→CIERRE, no shared data, partial data, B1 fallback |
| `dashboard.get.ts` | 10 | happy path, empty list, cache hit, cache miss+fill, B1 failure→502, per-form status combinations, progress calculation |
| Multi-user draft isolation | 5 | 2 users same callId → isolated drafts, delete one not affects other, submit one not affects other |
| Integration sequencing | 3 | CONTROL reject if INGRESO not submitted, ENTREGA reject if CONTROL not submitted, CIERRE reject if ENTREGA not submitted |

## Files to Create/Modify

### New Files
- `server/utils/helpers/userContext.ts`
- `server/utils/formSequencer.ts`
- `server/utils/crossFormPrefill.ts`
- `server/api/sbo9/dashboard.get.ts`
- `server/__tests__/utils/userContext.test.ts`
- `server/__tests__/utils/formSequencer.test.ts`
- `server/__tests__/utils/crossFormPrefill.test.ts`
- `server/__tests__/api/sbo9/dashboard.get.test.ts`

### Modified Files
- `server/utils/sbo9Client.ts` — add `listServiceCalls(userId?)`
- `server/api/sbo9/ingreso/draft.get.ts` — userId param
- `server/api/sbo9/ingreso/draft.post.ts` — userId param
- `server/api/sbo9/ingreso/submit.post.ts` — userId param + submission marker + shared snapshot
- `server/api/sbo9/control/draft.get.ts` — userId + cross-form pre-fill
- `server/api/sbo9/control/draft.post.ts` — userId param
- `server/api/sbo9/control/submit.post.ts` — userId + sequencing check + marker
- `server/api/sbo9/entrega/draft.get.ts` — userId + cross-form pre-fill
- `server/api/sbo9/entrega/draft.post.ts` — userId param
- `server/api/sbo9/entrega/submit.post.ts` — userId + sequencing check + marker
- `server/api/sbo9/cierre/draft.get.ts` — userId + cross-form pre-fill
- `server/api/sbo9/cierre/draft.post.ts` — userId param
- `server/api/sbo9/cierre/submit.post.ts` — userId + sequencing check + marker

### NOT Modified
- `server/utils/redisClient.ts` — already key-agnostic ✅
- `server/utils/types/sbo9.ts` — needs new types (DashboardEntry, FormStatus enum) — minor additions

## Recommendation

Start with:
1. `userContext.ts` helper (trivial, unlocks everything)
2. `formSequencer.ts` (pure logic, highly testable)
3. `crossFormPrefill.ts` (pure logic)
4. Update all 12 endpoint files (mechanical, same change per file)
5. Add `listServiceCalls()` to sbo9Client
6. Build dashboard endpoint last (depends on all above)

Split into 2 PRs:
- PR1: userContext + formSequencer + crossFormPrefill + all endpoint updates (~300 LOC)
- PR2: sbo9Client.listServiceCalls + dashboard endpoint + tests (~250 LOC)

## Risks

- Redis wipe loses submission markers → CIERRE could be submitted without prior forms. Mitigation: TTL 30 days + acceptable risk for current phase
- `listServiceCalls()` from B1 — unknown endpoint shape on sbo9dataapi. Need to verify against sbo9dataapi docs before implementing
- Dashboard N+1: 8 Redis reads per ServiceCall. With 50 calls = 400 Redis ops. Cache (5 min TTL) mitigates this.

## Ready for Proposal
Yes — design decisions are clear. One open question: **confirm B1 has a `listServiceCalls` endpoint in sbo9dataapi** before writing the dashboard spec.
