# Quick Start Guide - Missions System

## 🚀 Getting Started

### 1. Build the Project
```bash
cd /Users/can/Documents/GitHub/tixly-backend
npm run build
```

**Expected Output**: No errors, build successful ✅

---

## 📋 What Was Done

### Phase 1: Fixed 6 Critical Issues
1. ✅ Progress tracking (added `lifetimeProgress`)
2. ✅ Mission visibility (return all missions)
3. ✅ Room type matching (added `roomType` enum)
4. ✅ Daily reset (improved logic)
5. ✅ Mission initialization (initialize all)
6. ✅ Seeder updates (added `roomType`)

### Phase 2: Enhanced Cron Job
1. ✅ Daily reset now initializes missions for all users
2. ✅ Weekly cleanup removes expired missions
3. ✅ Manual execution functions for testing
4. ✅ Bulk initialization function for setup

### Phase 3: Fixed Dependencies
1. ✅ Installed `nodemailer` and `@types/nodemailer`
2. ✅ Build now passes without errors

---

## 🧪 Testing

### Test 1: Get All Missions
```bash
curl -X GET http://localhost:5000/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected**: Should return all active missions (not just 3)

### Test 2: Update Progress
```bash
curl -X POST http://localhost:5000/api/missions/progress \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action": "WATCH_ADS"}'
```

**Expected**: Progress should update correctly

### Test 3: Claim Reward
```bash
curl -X POST http://localhost:5000/api/missions/claim \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"missionProgressId": "PROGRESS_ID"}'
```

**Expected**: Reward should be claimed successfully

---

## 📅 Cron Jobs

### Daily Reset (00:00 UTC)
- Resets daily progress for all users
- Generates new daily missions
- Initializes missions for all users
- Logs progress with emoji indicators

### Weekly Cleanup (01:00 UTC Sunday)
- Deletes expired missions older than 7 days
- Keeps database clean
- Logs deleted count

### Health Check (Every Hour)
- Logs system status
- Confirms cron jobs are running

---

## 🔧 Manual Operations

### Run Daily Reset Manually
```typescript
import { runAllJobsManually } from './src/jobs/cron';

await runAllJobsManually();
```

### Initialize All Users
```typescript
import { initializeMissionsForAllUsers } from './src/jobs/cron';

await initializeMissionsForAllUsers();
```

---

## 📊 API Response Example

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
        "isAvailable": true,
        "isInProgress": false,
        "isCompleted": true,
        "isClaimed": false,
        "roomType": null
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
        "claimed": false,
        "isAvailable": true,
        "isInProgress": false,
        "isCompleted": true,
        "isClaimed": false
      }
    ]
  },
  "daily": [
    {
      "id": "progress-id",
      "title": "Daily Ad Watcher - Mon Oct 21 2025",
      "progress": 5,
      "lifetimeProgress": 0,
      "target": 10,
      "completed": false,
      "claimed": false,
      "isAvailable": true,
      "isInProgress": true,
      "isCompleted": false,
      "isClaimed": false,
      "roomType": null
    }
  ]
}
```

---

## 📁 Files Modified

| File | Changes |
|------|---------|
| `prisma/schema.prisma` | Added `lifetimeProgress` and `roomType` fields |
| `src/services/missionsService.ts` | Fixed progress tracking and initialization |
| `src/jobs/missionSeeder.ts` | Added `roomType` to missions |
| `src/jobs/cron.ts` | Enhanced with user initialization |
| `package.json` | Added nodemailer dependencies |

---

## 📚 Documentation

All documentation is in the root directory:

1. **FINAL_STATUS_REPORT.md** - Complete status overview
2. **CRON_JOB_UPDATES.md** - Cron job details
3. **MISSIONS_QUICK_REFERENCE.md** - API reference
4. **IMPLEMENTATION_CHECKLIST.md** - Testing checklist
5. **BEFORE_AFTER_COMPARISON.md** - Detailed comparison
6. **DAILY_MISSIONS_ENRICHMENT_PLAN.md** - Future ideas

---

## ✅ Verification Checklist

- [x] Build successful
- [x] No TypeScript errors
- [x] All imports resolved
- [x] Dependencies installed
- [x] Cron jobs configured
- [x] Documentation complete
- [ ] Tests passing (run tests)
- [ ] Deployed to staging (deploy)
- [ ] Verified in production (monitor)

---

## 🚀 Deployment

### Step 1: Build
```bash
npm run build
```

### Step 2: Migrate Database
```bash
npx prisma migrate deploy
```

### Step 3: Start Server
```bash
npm start
# or with PM2
pm2 start dist/server.js --name tixly-be
```

### Step 4: Verify
```bash
# Check logs
tail -f logs/app.log

# Test endpoint
curl -X GET http://localhost:5000/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 🆘 Troubleshooting

### Build Fails
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

### Cron Jobs Not Running
```bash
# Check if cron jobs are started
# Look for "🚀 Starting Tixly Backend Cron Jobs..." in logs
tail -f logs/app.log
```

### Users Not Getting Missions
```bash
# Run manual initialization
import { initializeMissionsForAllUsers } from './src/jobs/cron';
await initializeMissionsForAllUsers();
```

### Database Errors
```bash
# Reset database
npx prisma migrate reset --force

# Or just apply migrations
npx prisma migrate deploy
```

---

## 📞 Support

For detailed information, see:
- **FINAL_STATUS_REPORT.md** - Complete overview
- **CRON_JOB_UPDATES.md** - Cron job details
- **IMPLEMENTATION_CHECKLIST.md** - Testing guide

---

## ✨ Key Features

✅ **Accurate Progress Tracking** - Cumulative progress for continuous missions
✅ **All Missions Visible** - Users see complete mission ladder
✅ **Reliable Daily Reset** - Proper reset at midnight UTC
✅ **Automatic Initialization** - All users get missions automatically
✅ **Better UX** - Status flags show mission state
✅ **Robust Code** - No more string parsing bugs

---

**Status**: ✅ Ready for Deployment
**Build**: ✅ Passing
**Date**: October 21, 2025

