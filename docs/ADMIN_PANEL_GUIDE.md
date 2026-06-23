# Vinty Admin Panel — Development Guide

Guide for building and polishing the **admin panel** against the **tixly-backend** API. The admin UI is a separate frontend; this backend exposes all admin capabilities under `/api/admin` plus a few related routes.

**Related docs:** [`VINTY_AI_RESEARCH_BRIEF.md`](VINTY_AI_RESEARCH_BRIEF.md) · [`ECONOMICS.md`](ECONOMICS.md) · [`ENGAGEMENT_REFACTOR.md`](ENGAGEMENT_REFACTOR.md) · [`IOS_APP_HANDOFF.md`](IOS_APP_HANDOFF.md)

---

## 1. Architecture

```
┌─────────────────┐     Bearer JWT (isAdmin: true)     ┌──────────────────────┐
│  Admin Panel    │ ───────────────────────────────────► │  tixly-backend       │
│  (your UI)      │     /api/admin/*                     │  Express + Prisma    │
└─────────────────┘                                      └──────────┬───────────┘
                                                                    │
                                                         PostgreSQL + GoGift inventory
```

| Layer | Location |
|--------|----------|
| Admin routes | `src/modules/admin/routes.ts` |
| Admin controllers | `src/modules/admin/controller.ts`, `economicsController.ts` |
| Admin auth | `src/middlewares/admin.ts` |
| Gift card inventory | `POST /api/gift-cards/admin/add` (admin JWT) |
| Gift card stats | `GET /api/gift-cards/stats` (admin JWT) |
| Rate limit | `adminLimiter` — 200 req / 15 min on `/api/admin` |

**Create admin user (server):**

```bash
npm run db:create-admin
# or: npx ts-node --compiler-options '{"module":"commonjs"}' scripts/create-admin.ts
```

---

## 2. Authentication

### Login

```http
POST /api/admin/login
Content-Type: application/json

{ "email": "admin@vinty.com", "password": "..." }
```

**Response:**

```json
{ "token": "<JWT>" }
```

**JWT payload:** `{ "adminId": "<uuid>", "isAdmin": true }`  
**Expiry:** 1 day  
**Secret:** `ACCESS_TOKEN_SECRET` (same as user tokens — only `isAdmin: true` grants admin routes)

### All other admin requests

```http
Authorization: Bearer <token>
```

### Frontend auth checklist

- [ ] Store token as `admin_token` (separate from user app token)
- [ ] Redirect to login on `401` / `403`
- [ ] Do **not** use user `accessToken` on admin routes
- [ ] Logout = clear token client-side (no server logout endpoint)

### Middleware note

`authenticateAdmin` sets `req.admin` (not `req.user`). Any handler that reads `req.user.userId` for admin actions is wrong — use `req.admin.adminId`.

---

## 3. Recommended admin IA (Vinty-focused)

Prioritize what you operate **daily**. Deprioritize or hide legacy lottery/gems unless you revive them.

### Tier 1 — Daily operations

| Page | Purpose | Primary APIs |
|------|---------|--------------|
| **Dashboard** | Health at a glance | `GET /admin/stats`, `GET /admin/analytics?days=30` |
| **Packages & inventory** | $3–$100 tiers, stock counts | `GET /admin/packages`, `POST /gift-cards/admin/add`, `GET /gift-cards/stats` |
| **Gift card history** | Claims & redemptions timeline | `GET /admin/gift-cards/history` |
| **Users** | Search, ban, inspect | `GET /admin/users`, `GET /admin/users/:id/details` |
| **Economics** | eCPM, ticket thresholds | `GET /admin/economics`, `PUT /admin/economics` |

### Tier 2 — Support & growth

| Page | Purpose | APIs |
|------|---------|------|
| **User detail** | Tickets, ads, claims, referrals | `GET /admin/users/:id/details`, `GET /admin/user/:id/history` |
| **Notifications** | Push to user / broadcast | `POST /admin/notifications/send`, `POST /admin/notifications/broadcast` |
| **Audit log** | Gift card & admin actions | `GET /admin/audit-logs` |
| **Tickets analytics** | Source breakdown, top users | `GET /admin/tickets/stats` |

### Tier 3 — Legacy / optional (hide or “Advanced”)

| Page | Notes |
|------|--------|
| Withdrawals | Gem cash-out — legacy if Vinty is gift-card-only |
| Lottery rooms & draws | Old lottery system |
| User gem balance edit | `PUT /admin/users/:id/balance` |
| Manual jackpot | `POST /admin/users/jackpot` — gems only |

---

## 4. API reference

Base: `{API_URL}/api`

### 4.1 Dashboard

#### `GET /admin/stats`

```json
{
  "totalUsers": 1200,
  "activeUsers": 1150,
  "totalTickets": 450000,
  "totalGiftCards": 500,
  "availableGiftCards": 120,
  "redeemedGiftCards": 80,
  "totalValueRedeemed": 450.00,
  "newUsersToday": 12
}
```

**UI cards:** Users · Active · New today · Gift cards in stock · Total $ redeemed

#### `GET /admin/analytics?days=30`

Returns time series + funnel:

- `userGrowth` — daily signups
- `engagementMetrics` — daily ad views
- `ticketMetrics` — daily tickets created
- `revenueTrends` — gift card redemptions by $ (liability, not ad revenue)
- `conversionFunnel` — signup → ad → ticket → redemption %
- `topUsers` — by ad count
- `badgeStats`, `activeUsersTrend`

**Charts to build:** line charts for growth/ads/tickets; funnel widget; low-stock alert from packages API.

---

### 4.2 Users

#### `GET /admin/users`

**Query params:**

| Param | Example | Description |
|--------|---------|-------------|
| `page` | `1` | Page (default 50/page) |
| `limit` | `50` | Page size |
| `sortBy` | `createdAt`, `lastLogin`, `xp`, `tickets`, `ads` | Sort field |
| `sortOrder` | `asc`, `desc` | |
| `isBanned` | `true` / `false` | |
| `isVerified` | `true` / `false` | |
| `createdFrom`, `createdTo` | ISO dates | Signup range |
| `lastLoginFrom`, `lastLoginTo` | ISO dates | |
| `minTickets`, `maxTickets` | numbers | Filter by **available** tickets |

**Response:**

```json
{
  "data": [{
    "id": "...",
    "email": "...",
    "username": "...",
    "totalTickets": 1318,
    "totalAdsWatched": 133,
    "currentStreak": 2,
    "isBanned": false,
    "isVerified": true,
    "balance": 70,
    "createdAt": "...",
    "lastLoginAt": "..."
  }],
  "pagination": { "total", "page", "pageSize", "totalPages", "hasNextPage", "hasPreviousPage" },
  "stats": { "total", "active", "banned" }
}
```

**Note:** `totalTickets` here = **available** tickets (`usedForRedemption: false`), not lifetime earned.

#### `GET /admin/users/:id/details`

Rich user profile for support:

- Live available tickets, ads watched, streaks, referrals
- `ticketsBySource` — AD_WATCH, MISSION, BADGE, REFERRAL (extend UI for new sources: `DAILY_STREAK`, `REFERRAL_SIGNUP`, etc.)
- Recent tickets, claimed/redeemed gift cards, devices, badges

#### User actions

| Method | Path | Body |
|--------|------|------|
| `POST` | `/admin/users/:id/ban` | Toggle ban |
| `DELETE` | `/admin/users/:id` | Delete user |
| `POST` | `/admin/users` | Create user (support) |
| `PUT` | `/admin/users/:id/balance` | `{ "balance": 100 }` — gems |
| `POST` | `/admin/users/bulk/ban` | `{ "userIds": [], "isBanned": true }` |
| `POST` | `/admin/users/bulk/delete` | `{ "userIds": [] }` |
| `GET` | `/admin/users/:userId/badge-progress` | Ad mission progress |
| `GET` | `/admin/user/:id/history` | Full history (admin) |

---

### 4.3 Packages & gift cards (core Vinty)

#### Package CRUD — `GET/POST/PUT/DELETE/PATCH /admin/packages`

**List response fields:**

```json
{
  "id": "...",
  "packageName": "$3",
  "value": 3,
  "minTickets": 350,
  "isActive": true,
  "totalGiftCards": 100,
  "availableGiftCards": 42,
  "totalClaimed": 58
}
```

**Active ladder (defaults in `src/config/economics.ts`):**

| Package | Tickets |
|---------|---------|
| $3 | 350 |
| $5 | 550 |
| $10 | 1,000 |
| $25 | 2,200 |
| $50 | 5,500 |
| $100 | 12,000 |

**Create package:**

```http
POST /admin/packages
{ "packageName": "$3", "value": 3, "minTickets": 350, "description": "..." }
```

**Toggle active:** `PATCH /admin/packages/:id/toggle`

#### Import GoGift codes — `POST /gift-cards/admin/add`

```http
POST /api/gift-cards/admin/add
Authorization: Bearer <admin_token>

{
  "packageId": "<uuid>",
  "batchId": "gogift-2025-05-26",
  "cards": [
    { "code": "XXXX-YYYY", "pin": "1234", "url": "https://..." }
  ]
}
```

- Codes encrypted at rest (AES-256-GCM)
- Duplicate codes rejected via hash
- **Alert UI when `availableGiftCards` < threshold** (especially **$3**)

#### Gift card stats — `GET /gift-cards/stats`

Inventory overview for admin dashboard widgets.

#### Gift card history — `GET /admin/gift-cards/history` *(new)*

Paginated timeline of **claims** (ticket spend → code issued), with redemption status when the user marks the card used in-store.

**Does not return gift card codes** — only IDs and metadata. Use audit logs if you need security investigation.

**Query params:**

| Param | Example | Description |
|--------|---------|-------------|
| `page` | `1` | Page number (default 1) |
| `limit` | `50` | Page size (default 50, max **100**) |
| `sortOrder` | `desc` | Sort by `claimedAt` |
| `from`, `to` | ISO dates | Filter by claim date |
| `redeemedFrom`, `redeemedTo` | ISO dates | Filter by redemption date (implies redeemed) |
| `packageId` | uuid | Package tier filter |
| `email`, `username` | `canking` | Partial match (case-insensitive) |
| `batchId` | `gogift-2025-05-26` | GoGift import batch |
| `status` | `all`, `redeemed`, `unredeemed` | Claim lifecycle filter |

**Example:**

```http
GET /api/admin/gift-cards/history?page=1&limit=50&status=all&email=canking&sortOrder=desc
Authorization: Bearer <admin_token>
```

**Response:**

```json
{
  "data": [
    {
      "id": "claim-uuid",
      "giftCardId": "card-uuid",
      "userId": "user-uuid",
      "userEmail": "user@example.com",
      "username": "canking",
      "packageId": "pkg-uuid",
      "packageName": "$3",
      "packageValue": 3,
      "ticketsSpent": 350,
      "batchId": "gogift-2025-05-26",
      "claimedAt": "2025-05-20T12:00:00.000Z",
      "claimIP": "1.2.3.4",
      "claimUserAgent": "...",
      "status": "REDEEMED",
      "redeemedAt": "2025-05-21T09:00:00.000Z",
      "redemptionId": "redemption-uuid",
      "redeemedIP": "1.2.3.4",
      "redeemedUserAgent": "..."
    }
  ],
  "summary": {
    "totalClaims": 120,
    "redeemedCount": 95,
    "unredeemedCount": 25,
    "totalTicketsSpent": 45000,
    "totalValueUsd": 380.5
  },
  "pagination": {
    "total": 120,
    "page": 1,
    "pageSize": 50,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "meta": {
    "generatedAt": "2025-05-27T...",
    "durationMs": 42,
    "filtersApplied": { "status": "all", "email": "canking" }
  }
}
```

**UI recommendations:**

| Column | Source field |
|--------|----------------|
| Date | `claimedAt` |
| User | `userEmail` / `username` → link to user detail |
| Package | `packageName` (`packageValue`) |
| Tickets | `ticketsSpent` |
| Status | `status` badge (`CLAIMED` = issued, not used in store yet) |
| Redeemed | `redeemedAt` or `—` |
| Batch | `batchId` |

Row click → `GET /admin/users/:userId/details`  
Optional: link `giftCardId` → `GET /admin/audit-logs?entity=GiftCard`

---

### 4.4 Economics

#### `GET /admin/economics`

Returns full summary: eCPM, margin, per-package ticket math, estimated days at 15 ads/day.

#### `PUT /admin/economics`

```json
{
  "ecpmUsd": 4.39,
  "targetMargin": 0.25,
  "bonusTicketOverhead": 0.1,
  "ticketsPerPremiumAd": 5,
  "ticketsPerSponsoredAd": 10,
  "applyToPackages": true
}
```

Settings persist in `Setting` table keys:

- `economics.ecpm_usd`
- `economics.target_margin`
- `economics.bonus_overhead`
- `economics.tickets_per_premium_ad`
- `economics.tickets_per_sponsored_ad`

**Admin UI:** form + preview table + “Apply to packages” checkbox.

---

### 4.5 Badges & missions

| Method | Path | Use |
|--------|------|-----|
| `GET` | `/admin/badges` | List badges + unlock counts |
| `GET` | `/admin/missions` | List missions |
| `GET` | `/admin/badges-missions/stats` | Aggregate stats |
| `PATCH` | `/admin/badges/:id/toggle` | Enable/disable |
| `PATCH` | `/admin/missions/:id/toggle` | Enable/disable |

Daily missions are created by **cron** (`src/jobs/missionSeeder.ts`) — admin UI is read/toggle, not create (unless you add that).

---

### 4.6 Notifications

| Method | Path |
|--------|------|
| `POST` | `/admin/notifications/send` — one user |
| `POST` | `/admin/notifications/broadcast` — all / segment |
| `GET` | `/admin/notifications/history` |
| `GET` | `/admin/notifications/stats` |
| `GET` | `/admin/notifications/templates` |

Alternate routes under `/api/notifications/admin/*` also exist.

---

### 4.7 Withdrawals (legacy gems)

| Method | Path |
|--------|------|
| `GET` | `/admin/withdrawals` |
| `POST` | `/admin/withdrawals/:id/approve` |
| `POST` | `/admin/withdrawals/:id/reject` |
| `POST` | `/admin/withdrawals/:id/paid` |

Hide from main nav if not using gem withdrawals.

---

### 4.8 Lottery (legacy)

| Method | Path |
|--------|------|
| `GET/POST/PUT/DELETE` | `/admin/rooms`, `/admin/rooms/:id` |
| `GET` | `/admin/lotteries` |
| `POST` | `/admin/lotteries/:id/complete`, `/cancel` |

---

### 4.9 Settings

| Method | Path |
|--------|------|
| `GET` | `/admin/settings` |
| `POST` | `/admin/settings` — `{ "key", "value" }` |
| `POST` | `/admin/settings/bulk` |

---

### 4.10 Audit logs

| Method | Path | Query |
|--------|------|-------|
| `GET` | `/admin/audit-logs` | `adminEmail`, `action`, `entity`, `startDate`, `endDate`, `page`, `limit` |
| `GET` | `/admin/audit-logs/stats` | date range |

Gift card CREATE / CLAIM / REDEEM logged in `GiftCardAuditLog` + admin `auditLogService`.

---

### 4.11 Tickets

`GET /admin/tickets/stats` — totals, by source, recent activity, top users by ticket count.

---

## 5. Key admin workflows

### A. Daily morning check (5 min)

1. **Dashboard** — `newUsersToday`, `availableGiftCards`, `totalValueRedeemed`
2. **Packages** — stock per tier; flag **$3** / **$5** if low
3. **Analytics** — ad views yesterday vs 7-day avg
4. **Users** — filter `isBanned=false`, sort by `ads` desc — spot outliers

### B. Import GoGift batch

1. Create/select package (`$3`, etc.)
2. `POST /gift-cards/admin/add` with batch CSV parsed to `cards[]`
3. Verify `availableGiftCards` increased
4. Check `GET /admin/audit-logs?action=CREATE`

### C. Support ticket — “user didn’t get reward”

1. `GET /admin/users?email=...` or search
2. `GET /admin/gift-cards/history?email=...` — see claims/redemptions for that user
3. `GET /admin/users/:id/details` — ads, tickets, recent claims
4. `GET /admin/audit-logs` — gift card CREATE/CLAIM if needed
5. Ban if abuse: `POST /admin/users/:id/ban`

### D. Tune economy after Unity report

1. `GET /admin/economics` — note current eCPM
2. Update blended eCPM (iOS + Android)
3. `PUT /admin/economics` with `applyToPackages: true`
4. Communicate new thresholds to app (packages API picks up automatically)

### E. Referral fraud review

1. User detail — `totalReferrals`, ad count
2. Referrals are **PENDING** until referee watches 5 ads (see `ENGAGEMENT_REFACTOR.md`)
3. Ban sybil accounts; consider lowering daily referral cap in `src/config/referrals.ts`

---

## 6. Data model cheat sheet

| Entity | Admin relevance |
|--------|-----------------|
| `User` | bans, streaks, `totalTicketsEarned` (may be stale — use live counts in user detail) |
| `Package` | gift card tiers + `minTickets` |
| `GiftCard` | encrypted inventory, `isUsed` |
| `ClaimedPackage` | user spent tickets, received code |
| `RedeemedGiftCard` | user marked used in store |
| `Ticket` | `source`, `usedForRedemption` |
| `AdView` | ad watch log, `adType`, `ticketsGranted` |
| `Referral` | `PENDING` / `COMPLETED` |
| `AdminUser` | separate from `User` |
| `Setting` | economics + feature flags |

---

## 7. Frontend implementation patterns

### API client

```typescript
const adminApi = axios.create({
  baseURL: `${API_URL}/api/admin`,
  headers: { Authorization: `Bearer ${getAdminToken()}` },
});

// Gift cards use /api/gift-cards prefix
const giftCardApi = axios.create({
  baseURL: `${API_URL}/api/gift-cards`,
  headers: { Authorization: `Bearer ${getAdminToken()}` },
});
```

### Pagination

User list returns `{ data, pagination, stats }` — wire table + page controls to `pagination.hasNextPage`.

### Dates

Backend uses UTC for daily buckets in analytics. Display in admin timezone with clear label.

### Sensitive data

- Gift card **codes** only appear in audit/claim flows — never log in browser console in prod
- Admin panel should use **HTTPS only**

### Error handling

| Status | Meaning |
|--------|---------|
| 401 | Token expired → login |
| 403 | Not admin JWT |
| 400 | Validation (duplicate package name, etc.) |

---

## 8. Known gaps & polish backlog

Fix or account for these while polishing:

| Issue | Impact | Suggestion |
|--------|--------|------------|
| User list `totalTicketsEarned` = available only | Misleading column label | Label **“Available tickets”** |
| `User.totalTicketsEarned` field stale vs profile | Wrong lifetime stat | Use `COUNT(Ticket)` or backfill script |
| Dashboard `totalTickets` = all ticket rows | Inflated | Show “Ticket records” or filter available |
| Gem `balance` / withdrawals | Legacy | Hide or separate “Legacy” section |
| Lottery admin | Unused | Hide behind Advanced |
| No admin API for **referrals list** global | Support gap | Add `GET /admin/referrals` (future) |
| ~~No global gift card history~~ | — | **`GET /admin/gift-cards/history`** added |
| No **low-stock webhook** | Ops risk | Cron + email when `$3` stock < N |
| `AdMission` milestones | May be empty in DB | Seed + admin CRUD (future) |
| Ticket stats `bySource` | Missing new sources | Extend enum in UI |
| Admin login returns `token` not `accessToken` | Frontend mismatch | Document / normalize |

---

## 9. Suggested new admin pages (priority)

1. **Inventory dashboard** — per-package stock bar + import CSV drag-drop  
2. **Economics editor** — eCPM slider + package preview + apply  
3. **User 360°** — merge details + history + referral status (PENDING/COMPLETED)  
4. **Fraud flags** — users with high ads/day, rapid referrals, multiple accounts (needs new API)  
5. **Export** — CSV of claims/redemptions for accounting (can use history API + client export)  

---

## 10. Testing admin features

Use Postman collections:

- `docs/Tixly_API_Collection.postman_collection.json`
- `docs/Vinty_API.postman_collection.json`
- `docs/POSTMAN_COLLECTION_GUIDE.md`

**Smoke test after deploy:**

```bash
# Login
curl -X POST $API/api/admin/login -H 'Content-Type: application/json' \
  -d '{"email":"...","password":"..."}'

# Stats
curl -H "Authorization: Bearer $TOKEN" $API/api/admin/stats

# Packages
curl -H "Authorization: Bearer $TOKEN" $API/api/admin/packages

# Gift card history
curl -H "Authorization: Bearer $TOKEN" \
  "$API/api/admin/gift-cards/history?page=1&limit=20&status=all"
```

---

## 11. Backend files to touch when extending admin

| Change | Files |
|--------|--------|
| New admin endpoint | `src/modules/admin/routes.ts`, `controller.ts` |
| Economics | `src/config/economics.ts`, `economicsController.ts` |
| Gift cards | `src/services/giftCardService.ts`, `giftCards/` |
| Audit | `src/services/auditLogService.ts` |
| Auth | `src/middlewares/admin.ts` |

---

## 12. Agent prompt (admin panel frontend)

```
Build/polish the Vinty admin panel using docs/ADMIN_PANEL_GUIDE.md.

Stack: [React/Vue/etc.] — match existing admin repo.

Priority pages:
1. Dashboard (stats + analytics charts + low stock alerts)
2. Packages & gift card import (GoGift batch upload)
3. Gift card history (claims/redemptions table with filters)
4. Users list + user detail 360°
5. Economics editor (eCPM, apply to packages)

Auth: POST /api/admin/login → store token → Bearer on all requests.
Use /api/gift-cards/admin/add for inventory (admin token).

Hide legacy: lottery, withdrawals, gem balance unless in Advanced.
Label "Available tickets" not "Total earned" on user list.
```

---

*Last updated: admin gift card history API (`GET /admin/gift-cards/history`), performance indexes, paginated user history.*
