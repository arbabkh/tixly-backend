# Daily Missions Enrichment Plan

## Current State

Every night at 00:00 UTC, the missions table is truncated and 3 new daily missions are added:

1. **Daily Ad Watcher** - Watch 10 ads → +10 bonus tickets
2. **Daily Streak Keeper** - Maintain 3-day login streak → +15 bonus tickets
3. **Daily Recruiter** - Invite 1 friend → +50 bonus tickets

**Problem**: Same missions every day = boring, predictable, low engagement

---

## Enrichment Ideas

### Option 1: Randomized Targets
Vary the target numbers daily to keep it fresh:

```typescript
const dailyMissions = [
  {
    title: `Daily Ad Watcher - ${today.toDateString()}`,
    action: 'WATCH_ADS',
    target: randomBetween(8, 15),  // 8-15 ads instead of fixed 10
    rewardTickets: randomBetween(8, 15)
  },
  {
    title: `Daily Room Joiner - ${today.toDateString()}`,
    action: 'JOIN_ROOM',
    target: randomBetween(2, 5),   // 2-5 rooms
    rewardTickets: randomBetween(10, 20)
  },
  {
    title: `Daily Recruiter - ${today.toDateString()}`,
    action: 'INVITE',
    target: randomBetween(1, 3),   // 1-3 invites
    rewardTickets: randomBetween(30, 60)
  }
];
```

### Option 2: Rotating Mission Types
Different mission each day:

**Monday**: Ad Watching Focus
**Tuesday**: Room Joining Focus
**Wednesday**: Referral Focus
**Thursday**: Streak Focus
**Friday**: Mixed Challenge
**Saturday**: Bonus Day (2x rewards)
**Sunday**: Rest Day (easy missions)

### Option 3: Difficulty Levels
Easy/Medium/Hard missions with scaling rewards:

```typescript
const difficulties = {
  EASY: { target: 5, reward: 5 },
  MEDIUM: { target: 10, reward: 15 },
  HARD: { target: 20, reward: 40 }
};
```

### Option 4: Bonus Multipliers
Special bonus days:

- **2x Reward Days**: Random 1-2 days per week
- **Streak Bonus**: +50% if user completes 3 days in a row
- **Challenge Bonus**: +100% if user completes all 3 missions

### Option 5: Room Type Specific Missions
Target specific room types:

```typescript
{
  title: `Bronze Room Challenge - ${today.toDateString()}`,
  action: 'JOIN_ROOM',
  roomType: 'BRONZE',
  target: 3,
  rewardTickets: 10
},
{
  title: `Silver Room Challenge - ${today.toDateString()}`,
  action: 'JOIN_ROOM',
  roomType: 'SILVER',
  target: 2,
  rewardTickets: 20
}
```

---

## Recommended Implementation

### Phase 1: Quick Win (Easy)
Implement **Option 1: Randomized Targets**
- Minimal code changes
- Keeps missions fresh
- No new database fields needed
- Takes ~30 minutes

### Phase 2: Medium Effort
Add **Option 4: Bonus Multipliers**
- Add `bonusMultiplier` field to Mission
- Track completion streaks
- Implement bonus logic in claim endpoint
- Takes ~1-2 hours

### Phase 3: Full Enhancement
Combine **Options 2, 3, 5**
- Rotating mission types by day
- Difficulty levels
- Room type specific missions
- Takes ~3-4 hours

---

## Implementation Example (Phase 1)

```typescript
// src/jobs/missionSeeder.ts

export const generateDailyMissions = async () => {
  try {
    const today = new Date();
    const expiresAt = endOfDay(today);

    // Check if today's missions exist
    const existingDailyMissions = await prisma.mission.findFirst({
      where: {
        type: 'DAILY',
        expiresAt: { gte: startOfDay(today), lte: endOfDay(today) }
      }
    });

    if (existingDailyMissions) {
      console.log('📅 Daily missions already exist for today');
      return;
    }

    // Helper function
    const randomBetween = (min: number, max: number) => 
      Math.floor(Math.random() * (max - min + 1)) + min;

    const dailyMissions = [
      {
        title: `Daily Ad Watcher - ${today.toDateString()}`,
        description: `Watch ${randomBetween(8, 15)} ads to earn bonus tickets`,
        type: 'DAILY' as const,
        action: 'WATCH_ADS' as const,
        target: randomBetween(8, 15),
        rewardTickets: randomBetween(8, 15),
        rewardGems: 0,
        expiresAt
      },
      {
        title: `Daily Room Joiner - ${today.toDateString()}`,
        description: `Join ${randomBetween(2, 5)} rooms to earn bonus tickets`,
        type: 'DAILY' as const,
        action: 'JOIN_ROOM' as const,
        target: randomBetween(2, 5),
        rewardTickets: randomBetween(10, 20),
        rewardGems: 0,
        expiresAt
      },
      {
        title: `Daily Recruiter - ${today.toDateString()}`,
        description: `Invite ${randomBetween(1, 3)} friends to earn bonus tickets`,
        type: 'DAILY' as const,
        action: 'INVITE' as const,
        target: randomBetween(1, 3),
        rewardTickets: randomBetween(30, 60),
        rewardGems: 0,
        expiresAt
      }
    ];

    // Create missions
    for (const mission of dailyMissions) {
      await prisma.mission.create({ data: mission });
    }

    console.log('✅ Daily missions generated successfully');
  } catch (error) {
    console.error('❌ Error generating daily missions:', error);
  }
};
```

---

## Benefits of Enrichment

| Benefit | Impact |
|---------|--------|
| **Variety** | Users stay engaged with different missions |
| **Challenge** | Difficulty levels appeal to different user types |
| **Rewards** | Bonus multipliers incentivize completion |
| **Retention** | Daily missions drive daily active users (DAU) |
| **Monetization** | More engagement = more ad views = more revenue |

---

## Metrics to Track

After implementation, monitor:
- Daily mission completion rate
- Average reward claimed per user
- User retention (DAU/MAU)
- Ad views per user
- Referral rate

---

## Next Steps

1. ✅ All mission system fixes complete
2. ⏳ Choose enrichment option (recommend Phase 1)
3. ⏳ Implement and test
4. ⏳ Monitor metrics
5. ⏳ Iterate based on user behavior

---

**Recommendation**: Start with Phase 1 (Randomized Targets) for quick engagement boost, then evaluate user response before moving to more complex options.

**Last Updated**: October 21, 2025

