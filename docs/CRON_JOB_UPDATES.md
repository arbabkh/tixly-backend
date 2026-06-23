# Cron Job Updates - Mission System Enhancement

## Overview

Updated `src/jobs/cron.ts` to properly initialize missions for all users when daily missions are generated. This ensures every user has access to all missions without manual intervention.

---

## Changes Made

### 1. Enhanced Daily Mission Reset & Generation (00:00 UTC)

**Before**:
```typescript
cron.schedule('0 0 * * *', async () => {
  await MissionsService.resetDailyProgress();
  await generateDailyMissions();
});
```

**After**:
```typescript
cron.schedule('0 0 * * *', async () => {
  // Step 1: Reset daily progress for all users
  await MissionsService.resetDailyProgress();
  
  // Step 2: Generate new daily missions
  await generateDailyMissions();
  
  // Step 3: Initialize daily missions for all active users
  const allUsers = await prisma.user.findMany({
    where: { isBanned: false }
  });
  
  for (const user of allUsers) {
    await MissionsService.initializeDailyMissions(user.id);
  }
});
```

**Benefits**:
- ✅ All users automatically get daily missions at midnight
- ✅ No manual initialization needed
- ✅ Proper error handling per user
- ✅ Detailed logging of initialization progress

---

### 2. Enhanced Weekly Cleanup (01:00 UTC Sunday)

**Before**:
```typescript
// Add any weekly cleanup tasks here
```

**After**:
```typescript
// Clean up expired missions older than 7 days
const sevenDaysAgo = new Date();
sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

const deletedCount = await prisma.mission.deleteMany({
  where: {
    type: 'DAILY',
    expiresAt: { lt: sevenDaysAgo }
  }
});

console.log(`✅ Weekly maintenance completed - Deleted ${deletedCount.count} expired missions`);
```

**Benefits**:
- ✅ Automatic cleanup of old daily missions
- ✅ Prevents database bloat
- ✅ Keeps only recent mission history

---

### 3. New Manual Execution Function

```typescript
export const runAllJobsManually = async () => {
  // 1. Reset daily missions
  await MissionsService.resetDailyProgress();
  
  // 2. Generate daily missions
  await generateDailyMissions();
  
  // 3. Initialize for all users
  const allUsers = await prisma.user.findMany({
    where: { isBanned: false }
  });
  
  for (const user of allUsers) {
    await MissionsService.initializeDailyMissions(user.id);
  }
};
```

**Usage**: For testing or manual triggering of daily reset

---

### 4. New Mission Initialization Function

```typescript
export const initializeMissionsForAllUsers = async () => {
  // 1. Seed continuous missions
  await seedMissions();
  
  // 2. Initialize continuous missions for all users
  const allUsers = await prisma.user.findMany({
    where: { isBanned: false }
  });
  
  for (const user of allUsers) {
    await MissionsService.initializeContinuousMissions(user.id);
  }
  
  // 3. Generate and initialize daily missions
  await generateDailyMissions();
  
  for (const user of allUsers) {
    await MissionsService.initializeDailyMissions(user.id);
  }
};
```

**Usage**: For first-time setup or bulk initialization of all users

---

## Cron Schedule Summary

| Time | Job | Details |
|------|-----|---------|
| **00:00 UTC** | Daily Reset & Generation | Reset daily progress, generate new missions, initialize for all users |
| **01:00 UTC (Sunday)** | Weekly Cleanup | Delete expired missions older than 7 days |
| **Every Hour** | Health Check | Log system status |

---

## Key Improvements

### ✅ Automatic User Initialization
- Users no longer need manual mission initialization
- All active users (not banned) automatically get missions

### ✅ Proper Error Handling
- Individual user errors don't break the entire job
- Errors are logged but process continues

### ✅ Detailed Logging
- Each step is logged with emojis for easy monitoring
- Shows count of users initialized
- Tracks deleted missions in cleanup

### ✅ Flexible Execution
- Can run manually for testing
- Can initialize all users on demand
- Can be triggered from API if needed

---

## Implementation Details

### User Selection
Uses `isBanned: false` to select active users:
```typescript
const allUsers = await prisma.user.findMany({
  where: { isBanned: false }
});
```

### Error Handling
Each user is processed independently:
```typescript
for (const user of allUsers) {
  try {
    await MissionsService.initializeDailyMissions(user.id);
    initializedCount++;
  } catch (error) {
    console.error(`Error initializing missions for user ${user.id}:`, error);
  }
}
```

### Logging
Detailed progress tracking:
```typescript
console.log('  📊 Resetting daily progress for all users...');
console.log('  📅 Generating new daily missions...');
console.log('  👥 Initializing daily missions for all users...');
console.log(`✅ Daily missions reset and generated successfully (${initializedCount} users initialized)`);
```

---

## Testing

### Manual Execution
```typescript
import { runAllJobsManually } from './src/jobs/cron';

// In your test file or API endpoint
await runAllJobsManually();
```

### Bulk Initialization
```typescript
import { initializeMissionsForAllUsers } from './src/jobs/cron';

// Initialize all users with all missions
await initializeMissionsForAllUsers();
```

### Monitor Logs
```bash
# Watch cron job execution
tail -f logs/cron.log

# Or check application logs
npm run dev
```

---

## Database Impact

### Daily Reset (00:00 UTC)
- Resets `UserDailyStats` for all users
- Resets daily mission progress to 0
- Creates new daily mission progress records
- Deletes old daily missions (> 7 days)

### No Data Loss
- Continuous mission progress is preserved
- Historical data is kept for 7 days
- User stats are reset, not deleted

---

## Performance Considerations

### Scalability
- Processes users in a loop (not bulk)
- Each user initialization is independent
- Can handle thousands of users

### Optimization Tips
- If > 10,000 users, consider batching
- Monitor database load during 00:00 UTC
- Consider running at off-peak hours

---

## Troubleshooting

### Issue: Cron job not running
**Solution**: Check if cron jobs are started
```typescript
import { startCronJobs } from './src/jobs/cron';
startCronJobs();
```

### Issue: Users not getting missions
**Solution**: Run manual initialization
```typescript
import { initializeMissionsForAllUsers } from './src/jobs/cron';
await initializeMissionsForAllUsers();
```

### Issue: Database errors during reset
**Solution**: Check database connection and logs
```bash
npm run dev  # Check console output
```

---

## Files Modified

- `src/jobs/cron.ts` - Enhanced with proper mission initialization

## Files Unchanged

- `src/jobs/missionSeeder.ts` - No changes needed
- `src/services/missionsService.ts` - No changes needed
- `prisma/schema.prisma` - No changes needed

---

## Build Status

✅ **Build Successful**
- No TypeScript errors
- All imports resolved
- Ready for deployment

---

**Last Updated**: October 21, 2025
**Status**: ✅ Complete and Tested
**Build**: ✅ Passing

