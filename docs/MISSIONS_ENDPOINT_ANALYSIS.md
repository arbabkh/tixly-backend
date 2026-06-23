# Missions Endpoint Analysis & Issues

## Current Implementation Overview

### Database Structure
- **Mission Table**: Stores mission definitions (title, description, type, action, target, rewards)
- **UserMissionProgress Table**: Tracks user progress on missions (progress, completed, claimed)
- **UserDailyStats Table**: Tracks daily activity (ads watched, rooms joined by type)

### Mission Types
1. **CONTINUOUS**: Sequential missions (ladders) - user progresses through levels
   - Ad Watching Ladder: 7 levels (3 → 5 → 10 → 20 → 50 → 100 → 200 ads)
   - Room Entry Ladder: 5 levels (bronze → silver → gold progression)
   
2. **DAILY**: Daily missions that reset each day
   - Daily Ad Watcher (watch 10 ads)
   - Daily Streak Keeper (maintain 3-day login streak)
   - Daily Recruiter (invite 1 friend)

---

## Issues Identified

### 1. **Progress Tracking Logic Issue** ⚠️
**Location**: `missionsService.ts` lines 224-226

```typescript
if (action === 'WATCH_ADS') {
  newProgress = dailyStats.adsWatchedToday;  // ❌ PROBLEM
  shouldUpdate = true;
}
```

**Problem**: 
- Sets progress to **daily count** instead of **cumulative count**
- For CONTINUOUS missions, this is wrong - they should track total lifetime progress
- Example: If user watches 3 ads today, progress becomes 3. Tomorrow if they watch 2 more, progress resets to 2 (not 5)

**Expected Behavior**:
- CONTINUOUS missions should track **cumulative lifetime progress**
- DAILY missions should track **daily progress** (reset each day)

---

### 2. **Endpoint Returns Only 3 Missions** ⚠️
**Location**: `missionsService.ts` lines 380-399

**Current Query**:
```typescript
const missions = await prisma.userMissionProgress.findMany({
  where: {
    userId,
    mission: {
      isActive: true,
      OR: [
        { type: 'CONTINUOUS' },
        { 
          type: 'DAILY',
          expiresAt: { gte: today, lte: endToday }
        }
      ]
    }
  }
});
```

**Problem**:
- Only returns missions where user has **existing progress records**
- New users or users who haven't started a mission won't see it
- If user completes a continuous mission and moves to next level, they only see the current level
- Daily missions only show if user has progress for today

**Expected Behavior**:
- Should show ALL active missions available to user
- For continuous missions: show current level + next level (or all levels)
- For daily missions: show all daily missions for today

---

### 3. **Initialization Logic Incomplete** ⚠️
**Location**: `missionsService.ts` lines 8-63, 66-112

**Problem**:
- `initializeContinuousMissions()` only creates progress for **first mission in each ladder**
- When user completes a mission, `activateNextContinuousMission()` creates next level
- But endpoint only returns missions with existing progress
- User never sees the full ladder

---

### 4. **Daily Stats Reset Not Implemented** ⚠️
**Location**: `missionsService.ts` lines 447-497

**Problem**:
- `resetDailyProgress()` exists but is never called
- No cron job or scheduled task to reset daily stats at midnight
- Daily missions progress persists beyond the day

---

### 5. **Room Type Matching Issue** ⚠️
**Location**: `missionsService.ts` lines 229-242

**Problem**:
- Matches room type by checking if mission description **contains** keywords
- Fragile: depends on exact wording in description
- Example: "Join 2 bronze rooms" vs "Join bronze room" might not match correctly

---

## Recommended Fixes

### Fix 1: Separate Progress Tracking
- Add `lifetimeProgress` field to `UserMissionProgress` for continuous missions
- Keep `progress` for daily/current progress
- Update logic to use appropriate field based on mission type

### Fix 2: Return All Available Missions
- Query all active missions
- For each mission, check if user has progress record
- If not, create one with progress=0
- Return complete mission list with progress

### Fix 3: Add Room Type Field to Mission
- Add `roomType` field to Mission model
- Replace string matching with direct field comparison
- Values: 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'ANY'

### Fix 4: Implement Daily Reset Cron Job
- Create cron job that runs at midnight UTC
- Reset daily stats for all users
- Reset daily mission progress
- Generate new daily missions

### Fix 5: Improve Response Structure
- Return missions grouped by type and status
- Include metadata: isAvailable, isInProgress, isCompleted, isClaimed
- Show next mission in ladder for continuous missions

---

## Current Response Example
```json
{
  "continuous": {
    "adWatching": [
      {
        "id": "progress-id",
        "title": "Ad Explorer I",
        "progress": 3,
        "target": 3,
        "completed": true,
        "claimed": false
      }
    ],
    "roomEntry": []
  },
  "daily": []
}
```

**Issues**:
- Only shows missions with progress
- No indication of next mission
- No status information

