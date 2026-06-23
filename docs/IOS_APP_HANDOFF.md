# Vinty iOS App — Implementation Handoff

**Purpose:** Give another AI agent (or developer) full context to update the **iOS app** after backend changes in `tixly-backend`.  
**Backend repo:** `tixly-backend` (Express + Prisma + PostgreSQL). API prefix: `/api`.  
**Gift cards:** Sourced via **GoGift** ($1–$1000, $1 steps). Inventory is uploaded in admin.  
**Monetization:** Unity Ads (rewarded); mediation planned later.

---

## 1. Product goals (what we’re optimizing for)

| Goal | Why |
|------|-----|
| **Trust fast** | User must believe rewards are real → first redeem **$3** in ~3–4 weeks of normal use (not months). |
| **Clear ticket math** | 1 standard ad ≈ 1 ticket; milestones/spin/streak add extras. |
| **Sustainable business** | Small cards subsidized; $25+ stricter. Ad eCPM ~$4.39 (iOS Unity sample). |
| **Simple UX** | Remove legacy lottery/gems confusion where possible. |

**Core loop:** Watch ad → earn tickets → claim gift card package → reveal code (GoGift) → mark redeemed in app.

---

## 2. Yes — use a separate agent for iOS

- Open the **iOS project** in Cursor (or Xcode) as its own workspace/folder.
- Attach **this file** + optionally `docs/ECONOMICS.md` from the backend repo.
- Tell the agent: *“Implement per IOS_APP_HANDOFF.md; backend is already deployed.”*
- Backend agent context does **not** auto-transfer — this doc is the bridge.

---

## 3. Backend changes already made (deploy + migrate + build)

### Security / behavior
- Single ad reward path: `POST /api/user/ad-view` (preferred). `POST /api/tickets/watch` still works but is deprecated + same limits.
- `authenticateUser` checks `isBanned` on every request.
- Spin: **server** picks `column1/2/3` — client must **not** send symbols.
- Removed: `PATCH /api/user/gain-xp`, `POST /api/games/trigger-jackpot` (admin only now).
- Gift card admin routes require admin JWT.

### Gift card ladder (NEW)
| Package | Tickets | Policy | ~Days @ 15 ads/day |
|---------|---------|--------|---------------------|
| **$3** | **350** | First reward (acquisition) | ~23 |
| $5 | 550 | acquisition | ~37 |
| $10 | 1,000 | acquisition | ~67 |
| $25 | 2,200 | standard | ~147 |
| $50 | 5,500 | standard | — |
| $100 | 12,000 | standard | — |

- **$20 package** deactivated (legacy).
- Config source: `src/config/economics.ts` → `VINTY_PACKAGE_LADDER`.
- Seed/sync: `scripts/seed-packages.ts` or `scripts/sync-package-economics.ts`.

### Profile API enriched
`GET /api/user/profile` now returns `stats` object (see §5).

### Ad API
- Optional body: `{ "adType": "STANDARD" | "PREMIUM" | "SPONSORED" }` (only `STANDARD` for now).
- Response: `ticketsGiven`, `adsWatchedToday`, `dailyLimit`, etc.

### Ad milestones
- `GET /api/ads/missions` — includes `canClaim`.
- `POST /api/ads/missions/:milestoneViews/claim` — e.g. `/api/ads/missions/10/claim`.

---

## 4. API reference for iOS

**Base URL:** Your production/staging host (e.g. `https://api.vinty.app`).  
**Auth:** `Authorization: Bearer <accessToken>` unless noted.

### 4.1 Auth (unchanged flow)
| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/auth/register` | Returns `accessToken`, `refreshToken`, `user` |
| POST | `/api/auth/login` | `user.tickets` = **available** tickets |
| POST | `/api/auth/refresh` | Refresh tokens |

`user.tickets` on login = **available** (unspent), NOT lifetime earned.

### 4.2 Profile — **UPDATE iOS**
```
GET /api/user/profile
```

**Response (new shape):**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "username": "string",
    "balance": 0,
    "tickets": 1320,
    "level": 3,
    "levelProgress": 0.45,
    "totalAds": 132,
    "totalWinnings": 0,
    "avatarUrl": "https://...",
    "isVerified": false,
    "isBanned": false,
    "withdrawalThreshold": 100
  },
  "stats": {
    "ticketsAvailable": 1320,
    "ticketsEarnedLifetime": 2646,
    "ticketsSpent": 1326,
    "adsWatched": 132,
    "giftCardsClaimed": 2,
    "currentStreak": 3,
    "longestStreak": 5,
    "lotteryEntriesCount": 0,
    "nextPackage": {
      "packageName": "$3",
      "valueUsd": 3,
      "minTickets": 350,
      "ticketsRemaining": 0
    },
    "firstRewardPackageName": "$3"
  }
}
```

**iOS profile screen mapping:**

| UI label | Field | Notes |
|----------|-------|-------|
| **Header / hero ticket count** | `stats.ticketsAvailable` or `user.tickets` | Same value — spendable balance |
| **“Total earned” (optional)** | `stats.ticketsEarnedLifetime` | NOT for primary display |
| **Ads watched** | `stats.adsWatched` or `user.totalAds` | |
| **Gift cards claimed** | `stats.giftCardsClaimed` | Replace “Lotteries joined” |
| **Hide or de-emphasize** | `user.balance`, `user.totalWinnings`, `stats.lotteryEntriesCount` | Legacy gem/lottery |
| **Progress hint** | `stats.nextPackage` | e.g. “247 tickets to $3” |

**Bug to fix:** Grid showed **2646** as “Tickets” because app used lifetime/all tickets instead of `ticketsAvailable`.

### 4.3 Packages (rewards shop)
```
GET /api/packages
```

```json
{
  "success": true,
  "packages": [
    {
      "id": "uuid",
      "packageName": "$3",
      "value": 3,
      "minTickets": 350,
      "description": "$3 Gift Card — your first reward",
      "isActive": true,
      "availableCount": 12,
      "isAvailable": true,
      "isFirstReward": true,
      "policy": "acquisition",
      "sortOrder": 1
    }
  ]
}
```

**iOS:**
- Sort by `sortOrder` (already sorted server-side).
- Highlight package where `isFirstReward === true` (“Start here”).
- Show progress: `userTickets >= minTickets` → enable Claim; else “Need X more tickets”.
- If `!isAvailable` → “Out of stock”.

```
POST /api/packages/:packageId/claim
```
Body (optional): `{ "deviceId": "..." }`

Success returns decrypted `giftCard.code`, `pin`, `url` — treat as sensitive.

### 4.4 Economics transparency (optional onboarding / rewards screen)
```
GET /api/packages/economics
```
Public summary: ticket targets, estimated days — use for “How it works”.

### 4.5 Watch ad — **primary**
```
POST /api/user/ad-view
```
Body:
```json
{ "adType": "STANDARD" }
```

Success:
```json
{
  "success": true,
  "ticketsGiven": 1,
  "adType": "STANDARD",
  "estimatedRevenueUsd": 0.00439,
  "adsWatchedToday": 45,
  "dailyLimit": 200
}
```

Errors:
- `429` cooldown: `{ "error": "...", "timeRemaining": 8 }`
- `429` daily cap: `{ "error": "...", "limit": 200, "watchedToday": 200 }`

**iOS flow:**
1. User taps center play / “Watch ad”.
2. Show Unity **rewarded** ad (placement `Rewarded_iOS` / Android equivalent).
3. On **Unity rewarded complete** callback only → call `ad-view`.
4. Update local ticket count from response; refresh profile.

**Do NOT** call `POST /api/tickets/watch` in new code (deprecated).

Rate limit: 30 req / 15 min per user on `ad-view`.

### 4.6 Ad missions
```
GET /api/ads/missions
```
```json
[
  {
    "id": 1,
    "requiredViews": 10,
    "reward": 5,
    "currentViews": 12,
    "isCompleted": true,
    "isClaimed": false,
    "canClaim": true
  }
]
```

```
POST /api/ads/missions/10/claim
```

Show a “Claim” button when `canClaim`.

### 4.7 Spin wheel — **BREAKING CHANGE**
```
POST /api/games/spin-result
```
**Do not send** `column1/2/3` in body (ignored; server rolls).

**Response includes:**
```json
{
  "success": true,
  "combination": { "column1": "ticket", "column2": "gem", "column3": "play-icon" },
  "reward": { "type": "TICKET", "amount": 20, "label": "..." },
  "userBalance": { "tickets": 1340, "spinsRemaining": 0 },
  "isJackpot": false
}
```

**iOS:** Animate reels to match **response** symbols, then show reward.

```
GET /api/games/spin-status
```
Use before spin to show remaining spins.

### 4.8 Daily streak
```
GET /api/user/daily-check
```
Call once per app open / daily — awards streak tickets.

### 4.9 Gift cards (claimed / redeem)
```
GET /api/gift-cards/claimed
POST /api/gift-cards/:giftCardId/redeem
GET /api/gift-cards/history
```

### 4.10 Removed / do not call from app
| Endpoint | Status |
|----------|--------|
| `PATCH /api/user/gain-xp` | Removed |
| `POST /api/games/trigger-jackpot` | Admin only |
| `POST /api/missions/progress` | Dev only |

### 4.11 Lottery (legacy — hide in UI)
`/api/lottery/*` may still exist. Product decision: **hide** lottery tab until re-launched.

---

## 5. Recommended iOS screen changes

### 5.1 Onboarding (new or refreshed)

**Screens (suggested):**

1. **Welcome** — “Watch ads. Earn tickets. Get real gift cards.”
2. **How it works** (3 steps):
   - Watch a short ad → earn tickets
   - Save tickets (show $3 = 350 tickets as example from API or static)
   - Claim a gift card — codes appear instantly
3. **First goal** — “Your first reward: **$3** gift card” + progress bar at 0/350
4. **Permissions** — ads / tracking (ATT) as needed
5. **Sign up / Log in**

Copy should use **$3 first**, not $5.

Optional: fetch `GET /api/packages/economics` for live numbers.

### 5.2 Home / center play button
- After rewarded ad completes → `POST /api/user/ad-view`
- Show cooldown UI if 429 with `timeRemaining`
- Toast: “+1 ticket” or `+{ticketsGiven}`

### 5.3 Rewards (packages) screen
- List: **$3, $5, $10, $25, $50, $100**
- Badge on **$3**: “First reward” / “Best to start”
- Per row: progress bar `availableTickets / minTickets`
- Remove $20 if still cached locally

### 5.4 Profile (fix stats)

```
┌─────────────────────────────────┐
│  Avatar, email, Level bar       │
│  🎫 1,320 available tickets      │  ← stats.ticketsAvailable
│  "230 tickets to your next $3"  │  ← stats.nextPackage (if any)
├─────────────────────────────────┤
│  Invite friends                 │
├──────────┬──────────┬───────────┤
│ Ads      │ Gift     │ Earned    │  (optional 3rd: lifetime)
│ 132      │ cards 2  │ 2646      │
└──────────┴──────────┴───────────┘
```

Remove or hide: **Total balance (gems)**, **Lotteries joined**.

### 5.5 Claim success flow
1. Claim package → show code screen (copy, mask until tap)
2. CTA: “Mark as used” → `POST .../redeem`
3. Confetti / haptic for first $3 claim

---

## 6. Unity Ads (iOS)

- Placement: **Rewarded** ad unit (`Rewarded_iOS`).
- Unity dashboard does **not** disable playables on that screen — playables may still show.
- Grant tickets only on **rewarded completion**, then hit backend.
- Mediation (later): LevelPlay / AdMob — update when integrated.

---

## 7. GoGift / gift card UX

- User receives **code / PIN / URL** from claim API.
- Display clearly; warn to copy before leaving screen.
- No GoGift SDK in app — all via backend inventory.

---

## 8. State management tips

After any action that changes tickets, refresh:
- `GET /api/user/profile` (or update from ad-view / claim response)

Keep **available tickets** as single source of truth in UI (`user.tickets` / `stats.ticketsAvailable`).

---

## 9. Error handling

| Code | Meaning | UX |
|------|---------|-----|
| 401 | Token expired | Refresh token flow |
| 403 | Banned | “Account suspended” |
| 429 | Ad cooldown / daily limit | Show timer or “come back tomorrow” |
| 400 | Claim insufficient tickets / OOS | Show message from `message` |

---

## 10. Testing checklist (iOS QA)

- [ ] Register / login → profile shows `stats.ticketsAvailable`
- [ ] Watch ad → only after Unity reward → tickets increment
- [ ] Profile grid ≠ confusing lifetime as “available”
- [ ] Packages list shows **$3** first with `isFirstReward`
- [ ] Claim $3 (test inventory) → code displays
- [ ] Spin → no client symbols sent; animation matches server response
- [ ] Ad mission claim works when `canClaim`
- [ ] No calls to removed endpoints
- [ ] 429 cooldown shows wait time

---

## 11. Deployment note for backend (ops)

After pulling backend changes:
```bash
npx prisma migrate deploy
npx prisma generate
npm run build
pm2 restart <app>
npx ts-node --compiler-options '{"module":"commonjs"}' scripts/seed-packages.ts
```
Stock GoGift codes for **$3** package in admin before marketing “$3 first reward”.

---

## 12. Files in backend repo (for reference)

| File | Purpose |
|------|---------|
| `src/config/economics.ts` | Package ladder + ticket counts |
| `src/services/adRewardService.ts` | Ad watch logic |
| `src/modules/users/controller.ts` | Profile + ad-view |
| `src/modules/packages/controller.ts` | Package list + claim |
| `docs/ECONOMICS.md` | Economics summary |
| `docs/IOS_APP_HANDOFF.md` | This document |

---

## 13. Prompt you can paste into the iOS agent

```
You are updating the Vinty iOS app to match our backend (tixly-backend).

Read docs/IOS_APP_HANDOFF.md from the backend repo (or the attached handoff).

Implement:
1. Profile screen: use stats.ticketsAvailable for main ticket count; fix wrong lifetime display; replace lottery stat with giftCardsClaimed; show nextPackage progress.
2. Packages: $3 first reward (isFirstReward), new ticket thresholds, remove $20.
3. Ads: POST /api/user/ad-view after Unity rewarded complete only; handle 429 cooldown.
4. Spin: stop sending column symbols; animate to server response from spin-result.
5. Onboarding: explain watch ads → tickets → $3 first gift card (3-4 screens).
6. Remove/hide gems balance, lottery UI, gain-xp, trigger-jackpot.

Match existing app design language. Ask before adding new dependencies.
```

---

## 14. Invites (updated — anti-fraud)

Config in backend `src/config/referrals.ts`.

| Step | Behavior |
|------|----------|
| Apply code | `POST /api/invites/apply-code` — rate limited |
| Referee gets | **10 tickets** immediately |
| Referrer gets | **25 tickets** after referee watches **5 ads** |
| Rules | No self-referral; apply within **72h** of signup; max **15** referrals/day per referrer |

Response includes `status` (`PENDING` | `COMPLETED`), `qualifiesAfterAds`, `refereeTicketsAwarded`.

Validate: `GET /api/invites/validate/:code` — fixed to lookup by code.

---

## 15. Streaks & daily check (unified)

- Use `currentStreak` from login/profile (not legacy `streakCount` alone).
- `GET /api/user/daily-check` — once/day tickets (1–5), source `DAILY_STREAK`.
- Login updates streak via `updateStreakOnLogin` without granting daily tickets.

See `docs/ENGAGEMENT_REFACTOR.md` for full backend engagement changes.

---

*Last updated: package ladder $3; profile stats; security; engagement + referral anti-fraud.*
