# Missions System - Quick Reference Guide

## What Was Fixed

### ❌ Problem 1: Progress Reset Daily
**Issue**: Continuous missions progress was set to daily count, resetting each day
**Fix**: Added `lifetimeProgress` field to track cumulative progress
**Impact**: Users now see accurate cumulative progress on continuous missions

### ❌ Problem 2: Only 3 Missions Returned
**Issue**: Endpoint only returned missions with existing progress records
**Fix**: Query all active missions and create progress records as needed
**Impact**: Users now see all available missions, not just started ones

### ❌ Problem 3: Fragile Room Type Matching
**Issue**: Used string matching on mission description ("contains 'bronze'")
**Fix**: Added `roomType` enum field to Mission model
**Impact**: Reliable room type matching, no more string parsing bugs

### ❌ Problem 4: No Daily Reset
**Issue**: Daily missions didn't reset at midnight
**Fix**: Improved `resetDailyProgress()` to properly reset stats and missions
**Impact**: Daily missions now reset correctly at 00:00 UTC

### ❌ Problem 5: Incomplete Initialization
**Issue**: Only first mission in ladder was initialized
**Fix**: Initialize all missions for user on first call
**Impact**: Users see complete mission ladder

### ❌ Problem 6: Seeder Missing Room Types
**Issue**: Room entry missions had no roomType field
**Fix**: Updated seeder to include roomType for all room missions
**Impact**: Proper room type tracking from the start

---

## Key Files Modified

| File | Changes |
|------|---------|
| `prisma/schema.prisma` | Added `lifetimeProgress` and `roomType` fields |
| `src/services/missionsService.ts` | Fixed progress tracking, initialization, and reset logic |
| `src/jobs/missionSeeder.ts` | Added `roomType` to room entry missions |

---

## API Response Changes

### New Fields in Response
- `lifetimeProgress`: Cumulative progress for continuous missions
- `roomType`: Room type for room entry missions (BRONZE, SILVER, GOLD, PLATINUM, ANY)
- `isAvailable`: Mission is available to user
- `isInProgress`: User has started but not completed
- `isCompleted`: Mission is completed
- `isClaimed`: Reward has been claimed

### Example Response
```json
{
  "continuous": {
    "adWatching": [
      {
        "id": "progress-id",
        "title": "Ad Explorer I",
        "progress": 3,
        "lifetimeProgress": 3,
        "target": 3,
        "completed": true,
        "claimed": false,
        "isCompleted": true,
        "isClaimed": false
      }
    ],
    "roomEntry": [
      {
        "id": "progress-id",
        "title": "Bronze Rookie",
        "roomType": "BRONZE",
        "progress": 2,
        "lifetimeProgress": 2,
        "target": 2,
        "completed": true,
        "claimed": false
      }
    ]
  },
  "daily": [
    {
      "id": "progress-id",
      "title": "Daily Ad Watcher - Mon Oct 21 2025",
      "progress": 5,
      "target": 10,
      "completed": false,
      "claimed": false,
      "isInProgress": true
    }
  ]
}
```

---

## Testing Commands

### 1. Get All Missions
```bash
curl -X GET http://localhost:5000/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 2. Update Mission Progress (Testing)
```bash
curl -X POST http://localhost:5000/api/missions/progress \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action": "WATCH_ADS"}'
```

### 3. Claim Mission Reward
```bash
curl -X POST http://localhost:5000/api/missions/claim \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"missionProgressId": "PROGRESS_ID"}'
```

---

## Cron Job Schedule

| Time | Job | Status |
|------|-----|--------|
| 00:00 UTC Daily | Reset daily missions & stats | ✅ Active |
| 00:05 UTC Daily | Generate new daily missions | ✅ Active |
| Every Hour | Health check | ✅ Active |

---

## Database Schema Changes

### New Enum
```typescript
enum RoomType {
  BRONZE
  SILVER
  GOLD
  PLATINUM
  ANY
}
```

### Updated Models
```typescript
// UserMissionProgress
lifetimeProgress Int @default(0)

// Mission
roomType RoomType?
```

---

## Migration Status

✅ **Migration Applied**: `add_lifetime_progress_and_room_type`
✅ **Database Reset**: Complete
✅ **Prisma Client Generated**: Up to date

---

## Next: Enrich Daily Missions

The daily missions are currently truncated and regenerated each night with only 3 missions:
1. Daily Ad Watcher (watch 10 ads)
2. Daily Streak Keeper (maintain 3-day streak)
3. Daily Recruiter (invite 1 friend)

**Potential Enhancements**:
- Add more variety to daily missions
- Randomize mission targets
- Add difficulty levels
- Rotate mission types
- Add bonus multipliers

See `MISSIONS_ENDPOINT_ANALYSIS.md` for details.

---

**Last Updated**: October 21, 2025
**Status**: ✅ All Fixes Complete

