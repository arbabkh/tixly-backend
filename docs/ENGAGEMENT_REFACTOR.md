# Engagement systems refactor (missions, streaks, badges, invites)

## Streaks (unified)

- **Single source of truth:** `User.currentStreak`, `longestStreak`, `lastStreakCheckAt`, `lastDailyRewardAt`
- **`streakCount`** kept in sync with `currentStreak` for older clients
- **Login:** `StreakService.updateStreakOnLogin()` — updates streak only, no tickets
- **Daily reward:** `GET /api/user/daily-check` → `StreakService.claimDailyReward()` — 1–5 tickets once per day, source `DAILY_STREAK`
- **Badges** (`STREAK_DAYS`) use `currentStreak` / `longestStreak`
- **Daily mission `MAINTAIN_STREAK`** now updates when streak changes (via `updateStreakMissionProgress`)

## Missions

- **Claim** increments `totalMissionsCompleted` and `totalTicketsEarned`
- **Gems removed** from continuous ladder seeds (`rewardGems: 0`)
- **`MAINTAIN_STREAK`** daily mission wired to real login streak

## Badges

- **`TICKETS_EARNED`** uses `user.totalTicketsEarned` (not all ticket rows including spent)
- **First Redeemer** threshold updated to **$3** cumulative (re-run badge seed or admin update)

## Invites (anti-fraud)

Config: `src/config/referrals.ts`

| Rule | Value |
|------|--------|
| Referee signup bonus | 10 tickets (immediate) |
| Referrer bonus | 25 tickets (after qualify) |
| Referee must watch ads | 5 |
| Apply code within | 72 hours of signup |
| Max referrals per referrer / day | 15 |
| Self-referral | Blocked |
| `maxUsages` on code | Enforced if ≥ 0 |

**Flow:**
1. `POST /api/invites/apply-code` → referral `PENDING`, referee gets 10 tickets
2. When referee completes **5 ad views** → referral `COMPLETED`, referrer gets 25 tickets + mission/badge hooks
3. Rate limit on apply-code (`strictLimiter`)

**Fixed:** `GET /api/invites/validate/:code` now looks up by code string (was broken).

## Migration

```bash
npx prisma migrate deploy
npm run build
```

## iOS updates needed

- Invite copy: friend earns bonus after you watch 5 ads; you get 10 tickets now
- Daily streak: use `currentStreak` from profile/login; `daily-check` response shape updated
- Referral list may show `PENDING` status
