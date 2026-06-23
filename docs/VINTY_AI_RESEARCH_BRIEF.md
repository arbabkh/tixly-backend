# Vinty AI Research Brief

This document gives AI agents, market researchers, and growth advisors enough context to reason about Vinty without needing to reverse-engineer the backend first.

Use it as the primary prompt attachment when asking for deep research about countries, ad monetization, App Store positioning, keywords, reward economics, user acquisition, fraud risk, or go-to-market strategy.

---

## 1. One-line product description

Vinty is a mobile rewards app where users watch rewarded ads, complete engagement actions, earn tickets, and redeem those tickets for real gift cards.

---

## 2. What Vinty is

Vinty is not a shopping app, casino, lottery app, crypto app, or cash withdrawal app.

The current product direction is:

- Rewarded advertising app.
- Ticket-based loyalty economy.
- Gift-card redemption experience.
- Mobile-first consumer app.
- Simple daily engagement loop.
- Real rewards, with fraud controls and admin-managed inventory.

The app should be explained to users as:

> Watch short ads, earn tickets, complete bonuses, and redeem tickets for gift cards.

Avoid positioning Vinty as gambling, betting, "free money", sweepstakes, investment, passive income, or guaranteed income.

---

## 3. Core user loop

1. User signs up or logs in.
2. User watches a rewarded ad.
3. Backend grants tickets after the ad reward callback succeeds.
4. User can earn extra tickets through missions, streaks, referrals, and spin rewards.
5. User saves enough tickets for a gift-card package.
6. User claims a package.
7. Backend assigns one encrypted gift-card code from inventory.
8. User views and redeems the gift card.

Primary loop:

```text
Open app -> Watch ad -> Earn ticket -> Progress toward gift card -> Claim reward -> Return tomorrow
```

---

## 4. Current backend facts

Backend repo:

- Name: `tixly-backend`
- Runtime: Express + TypeScript
- Database: PostgreSQL via Prisma
- API prefix: `/api`
- Admin APIs: `/api/admin/*`
- Reward inventory: GoGift gift cards uploaded by admin
- Ad monetization: Unity Ads rewarded ads today; mediation can be added later

Important API endpoints:

- `POST /api/user/ad-view` records a rewarded ad and grants tickets.
- `GET /api/packages` lists active gift-card packages.
- `POST /api/packages/:packageId/claim` spends tickets and assigns a gift card.
- `GET /api/gift-cards/claimed` shows claimed, unredeemed cards.
- `POST /api/gift-cards/:giftCardId/redeem` marks a gift card as redeemed.
- `GET /api/ads/missions` lists ad milestones.
- `POST /api/ads/missions/:views/claim` claims milestone ticket bonuses.
- `GET /api/user/profile` returns user tickets, stats, and next reward progress.

---

## 5. Reward economy

Current ticket rules:

- Standard rewarded ad: 1 ticket.
- Premium ad: 5 tickets.
- Sponsored ad: 10 tickets.
- Daily standard ad cap: 200 ads.
- Standard ad cooldown: 10 seconds.
- Premium ad cap: 30 per day.
- Sponsored ad cap: 20 per day.
- Daily streak reward: 1-5 tickets.
- Referral referee signup bonus: 10 tickets.
- Referral referrer bonus: 25 tickets after the referred user watches 5 ads.
- Spin token: 1 token per `ADS_PER_SPIN_TOKEN` ads, currently defaulting to 10.

Current economics assumptions:

- Reference eCPM: `$4.39`
- Revenue per impression at `$4.39` eCPM: `$0.00439`
- Standard ad revenue estimate: about `$0.00439` per completed rewarded ad
- Target margin in backend config: `25%`
- Bonus ticket overhead in backend config: `10%`

Important formula:

```text
revenuePerImpression = eCPM / 1000
breakEvenTickets = ceil(giftCardUsd * 1.25 * 1.1 / revenuePerImpression)
```

The current storefront does not use pure break-even ticket counts for every package. Small packages are intentionally more generous for acquisition and trust.

---

## 6. Current gift-card ladder

Active package ladder:

| Package | Required Tickets | Policy | Approx. days at 15 standard ads/day |
|---|---:|---|---:|
| `$3` | 350 | First reward / acquisition | 23 |
| `$5` | 550 | Acquisition | 37 |
| `$10` | 1,000 | Acquisition | 67 |
| `$25` | 2,200 | Standard | 147 |
| `$50` | 5,500 | Standard | 367 |
| `$100` | 12,000 | Standard | 800 |

Strategic reason:

- The first reward must feel reachable.
- The `$3` card exists to build trust.
- Larger cards can be stricter because users already trust the app.

Key question for AI researchers:

> Are these ticket thresholds sustainable in each target country after real eCPM, fill rate, ad completion rate, acquisition cost, gift-card cost, payment fees, fraud, and bonus tickets?

---

## 7. Money model

Vinty earns money from rewarded ad impressions.

Main revenue source:

- Rewarded video ads from Unity Ads.

Future revenue sources to research:

- Ad mediation: AppLovin MAX, ironSource LevelPlay, Google AdMob mediation.
- Offerwall partners.
- Sponsored ad campaigns.
- Brand surveys.
- Country-specific gift-card sponsorships.
- Direct advertiser campaigns.

Main costs:

- Gift-card inventory cost.
- App Store / Play Store compliance work.
- Ad network fees already reflected in eCPM.
- Infrastructure and database costs.
- Fraud losses.
- User acquisition campaigns.
- Support and reward disputes.

Critical unit economics:

```text
Gross ad revenue per user
- gift-card cost
- bonus ticket cost
- fraud cost
- user acquisition cost
- support / infra cost
= contribution margin
```

Important metrics to research and track:

- eCPM by country.
- Fill rate by country.
- Rewarded ad completion rate.
- Ads watched per DAU.
- Tickets earned per DAU.
- Tickets spent per DAU.
- Gift-card claim rate.
- Gift-card redemption rate.
- Cost per install.
- D1 / D7 / D30 retention.
- Fraud rate.
- Support tickets per 1,000 users.
- Revenue per daily active user.
- Lifetime value.
- Payback period.

---

## 8. Country strategy

Vinty should not launch everywhere at once.

Countries should be scored by:

- Rewarded ad eCPM.
- Ad fill rate.
- iOS vs Android ad monetization.
- Gift-card availability through GoGift or alternative suppliers.
- User acquisition cost.
- App Store / Play Store policy risk.
- Fraud risk.
- Reward expectations.
- English-language usability.
- Local payment and tax complexity.
- Support burden.
- Competition from other rewards apps.

Initial country candidates for research:

- United States.
- Canada.
- United Kingdom.
- Australia.
- Germany.
- Netherlands.
- Sweden.
- Norway.
- Denmark.
- Finland.
- Switzerland.
- Ireland.

Why these are candidates:

- Generally stronger ad monetization than low-eCPM markets.
- Better gift-card availability.
- Higher advertiser demand.
- More familiar reward-app behavior.
- Easier English-first launch in some markets.

Countries that need extra caution:

- Countries with low rewarded-ad eCPM.
- Countries with high fraud or emulator abuse.
- Countries where gift-card supply is weak.
- Countries where "earn money" apps face stricter compliance or store review risk.
- Countries where users expect cash, mobile money, or local vouchers rather than global gift cards.

Research output requested from AI agents:

```text
For each country, estimate:
- Rewarded video eCPM range.
- Fill rate.
- Expected revenue per 100 completed ads.
- Best gift-card types.
- Minimum attractive reward amount.
- User acquisition cost estimate.
- Competitor intensity.
- Compliance/store policy concerns.
- Fraud risk level.
- Recommended launch priority: high / medium / low.
```

---

## 9. Keyword and App Store strategy

Vinty should target safe, policy-friendly keywords around rewards, gift cards, and daily bonuses.

Primary keyword themes:

- rewards app
- gift cards
- earn gift cards
- rewarded ads
- daily rewards
- free gift cards
- watch ads earn rewards
- earn tickets
- reward games
- daily bonus
- loyalty rewards
- redeem gift cards

Avoid or use carefully:

- cash app
- make money fast
- passive income
- gambling
- casino
- lottery
- betting
- crypto rewards
- guaranteed money
- instant cash
- real money games

Reason:

Vinty has legacy lottery/gem code in the backend, but the active product direction is gift-card rewards. App Store positioning should reduce gambling and financial-services risk.

Suggested App Store title directions:

- `Vinty: Gift Card Rewards`
- `Vinty Rewards`
- `Vinty: Watch & Earn Rewards`

Suggested subtitle directions:

- `Earn tickets. Redeem gift cards.`
- `Daily rewards and gift cards`
- `Watch ads, collect tickets`

AI keyword research tasks:

```text
Research App Store and Google Play keyword opportunities for a rewarded gift-card app named Vinty.
For each target country, return:
- Top search keywords.
- Keyword difficulty.
- Estimated traffic.
- Competitor apps ranking for those keywords.
- Suggested title, subtitle, short description, and long description.
- Keywords to avoid for policy reasons.
- Localization recommendations.
```

---

## 10. Competitor categories

AI agents should compare Vinty against:

- Rewarded ad apps.
- Survey reward apps.
- Offerwall apps.
- Gift-card reward apps.
- Receipt scanning reward apps.
- Casual game reward apps.
- Loyalty and points apps.

Competitors to research by country:

- Mistplay.
- Swagbucks.
- InboxDollars.
- Freecash.
- Cash Giraffe.
- JustPlay.
- Playtime reward apps.
- AppKarma-style apps.
- Rewarded Play.
- Google Opinion Rewards.

Research questions:

- What reward promise do competitors make?
- How fast can users reach first payout?
- What minimum payout do they use?
- Which gift cards do they offer?
- Which ad networks or offerwalls do they appear to use?
- What are the common complaints in reviews?
- What keywords do they rank for?
- What countries do they support?
- What fraud/compliance issues do they mention?

---

## 11. Fraud and abuse risks

Vinty is vulnerable to reward-app abuse.

Important fraud vectors:

- Emulator farms.
- VPN/proxy traffic.
- Multiple accounts per device.
- Referral self-abuse.
- Rewarded ad callback spoofing.
- Reinstall farming.
- Bot-driven ad views.
- Gift-card claim abuse.
- Device reset abuse.
- Suspiciously high daily ad counts.

Existing backend protections:

- Auth required for reward endpoints.
- Ad cooldowns.
- Daily ad caps by ad type.
- Referral qualification requires referred user to watch 5 ads.
- Gift-card claim audit logs store IP, user agent, and device ID.
- Gift-card codes are encrypted.
- Admin can inspect users and gift-card history.

Recommended research and roadmap:

- Device fingerprinting.
- Ad network server-to-server verification.
- VPN/proxy detection.
- Per-device account limits.
- Claim velocity limits.
- Country/IP consistency checks.
- Delayed first redemption for suspicious users.
- Manual review for high-value cards.
- Fraud score before gift-card claim.

AI fraud research task:

```text
Design a fraud prevention system for Vinty that protects gift-card inventory without hurting normal users.
Include:
- Risk signals.
- Thresholds.
- Manual review rules.
- Country-specific fraud concerns.
- Server-side ad verification.
- Referral abuse prevention.
- Gift-card claim throttling.
```

---

## 12. Product positioning

Best positioning:

> Vinty is a simple daily rewards app. Watch short ads, collect tickets, and redeem real gift cards.

Trust messaging:

- Real gift cards.
- Clear ticket progress.
- First reward is reachable.
- No confusing points math.
- No gambling required.
- No purchase required.
- User controls when to watch ads.

Avoid promising:

- Guaranteed income.
- Fast money.
- Employment-like earnings.
- Cash withdrawals unless implemented.
- Unlimited rewards.
- Instant high-value payouts.

Recommended onboarding:

1. Explain tickets.
2. Show first target: `$3 gift card`.
3. Explain that 1 standard ad earns 1 ticket.
4. Show bonuses: streaks, missions, referrals, spins.
5. Show progress bar to first reward.
6. Show real gift-card inventory availability.

---

## 13. Deep research master prompt

Use this prompt with a research-capable AI agent:

```text
You are researching Vinty, a mobile rewarded-ad app where users watch ads, earn tickets, and redeem tickets for gift cards.

Known product facts:
- Standard rewarded ad grants 1 ticket.
- Reference Unity Ads iOS eCPM is $4.39, or $0.00439 per completed impression.
- Gift-card ladder is:
  - $3 = 350 tickets
  - $5 = 550 tickets
  - $10 = 1,000 tickets
  - $25 = 2,200 tickets
  - $50 = 5,500 tickets
  - $100 = 12,000 tickets
- First reward is intentionally subsidized to build user trust.
- Gift cards are supplied through GoGift inventory uploaded by admin.
- App should be positioned as gift-card rewards, not gambling, betting, crypto, or income.
- Current ad network is Unity Ads; mediation may be added later.

Research the best launch and monetization strategy for Vinty.

Please produce:
1. Best countries to launch first, with reasoning.
2. Estimated rewarded video eCPM by country.
3. Expected revenue per user at 5, 10, 15, 25, and 50 ads/day.
4. Whether current ticket thresholds are sustainable by country.
5. Recommended ticket thresholds if eCPM differs from $4.39.
6. Best ad mediation stack.
7. Best gift-card types by country.
8. App Store and Google Play keyword strategy.
9. Competitor analysis.
10. User acquisition strategy.
11. Fraud risks and controls.
12. Compliance and policy risks.
13. 30-day launch plan.
14. Metrics dashboard to track from day one.

Prioritize practical recommendations. Clearly separate facts, assumptions, estimates, and unknowns.
```

---

## 14. Decision checklist for the founder

Before launching paid acquisition:

- Confirm target country.
- Confirm available gift-card inventory for that country.
- Confirm actual eCPM from live test traffic.
- Confirm ad fill rate.
- Confirm first reward cost and expected time to redeem.
- Confirm App Store and Google Play wording.
- Confirm fraud thresholds.
- Confirm support flow for missing or invalid gift cards.
- Confirm admin dashboard can monitor inventory and claims.
- Confirm unit economics for at least 3 scenarios: conservative, base, optimistic.

Before changing ticket prices:

- Estimate revenue per completed ad.
- Include bonus ticket inflation.
- Include fraud loss.
- Include gift-card cost.
- Include desired margin.
- Keep first reward reachable.
- Do not make large reward promises before measuring real eCPM.

---

## 15. What is still unknown

These items require real market research or live data:

- Actual eCPM by country.
- Actual fill rate by country.
- iOS vs Android monetization gap.
- Real user retention.
- Real ads watched per user per day.
- Real completion rate.
- Actual CPI from paid acquisition.
- Gift-card supplier costs and restrictions by country.
- Country-specific tax or reward-app compliance obligations.
- Store review sensitivity to wording.
- Fraud rate by launch country.

AI agents should not treat these as known facts. They should estimate, cite sources where possible, and recommend validation tests.
