# Vinty reward economics

## Active package ladder (GoGift: $1–$1000)

Configured in `src/config/economics.ts` → `VINTY_PACKAGE_LADDER`.

| Package | Tickets | Policy | ~Days @ 15 ads/day |
|---------|---------|--------|---------------------|
| **$3** | 350 | First reward (subsidized) | ~23 |
| $5 | 550 | acquisition | ~37 |
| $10 | 1,000 | acquisition | ~67 |
| $25 | 2,200 | standard | ~147 |
| $50 | 5,500 | standard | — |
| $100 | 12,000 | standard | — |

Legacy **$20** is deactivated when running `scripts/seed-packages.ts`.

## Unity reference (iOS sample)

| Metric | Value |
|--------|-------|
| eCPM | $4.39 |
| Revenue / impression | $0.00439 |

Break-even formula (admin reference only — storefront uses ladder tickets above):

```
ticketsRequired = ceil(giftCardUsd × 1.25 × 1.1 / 0.00439)
```

## Deploy / sync packages

```bash
npx prisma migrate deploy
npm run build
npx ts-node --compiler-options '{"module":"commonjs"}' scripts/seed-packages.ts
```

Or admin: `PUT /api/admin/economics` with `{ "applyToPackages": true }`.

## Mobile

See **`docs/IOS_APP_HANDOFF.md`** for full iOS integration guide.

### Key APIs

- `POST /api/user/ad-view` — `{ "adType": "STANDARD" }`
- `GET /api/packages` — includes `isFirstReward` on `$3`
- `GET /api/user/profile` — includes `stats.ticketsAvailable`, `stats.nextPackage`
- `POST /api/ads/missions/:views/claim`
