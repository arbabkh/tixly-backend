# 🔍 Daily Progress Debug Guide

## The Issue

You're seeing `progress: 0` for daily missions in production, but locally it shows `progress: 4`.

## What I Found

**Locally** (with latest code):
```
✅ Daily Ad Watcher progress: 4/10
✅ Logs show missions are found correctly
```

**Production** (with old code):
```
❌ Daily Ad Watcher progress: 0/10
❌ No debug logs to see what's happening
```

## The Solution

I added debug logging to see exactly what's happening. Now you need to:

1. **Deploy the latest code** to production
2. **Check the logs** to see what's happening
3. **Identify the issue** from the logs

## Deploy Steps

```bash
ssh root@srv777326
cd /home/tixly/tixly-backend

# Pull latest code
git pull origin main

# Verify you have the latest commit
git log --oneline -1
# Should show: f3a9c38 Add debug logging to mission initialization and retrieval

# Rebuild
npm run build

# Restart
pm2 restart tixly-be

# Watch logs
pm2 logs tixly-be --lines 100
```

## What to Look For in Logs

After restarting, watch for these log messages:

```
🔍 Looking for daily missions between [DATE] and [DATE]
📋 Found X daily missions for today
🔍 getUserMissions - Looking for missions between [DATE] and [DATE]
📋 getUserMissions - Found X total missions (Y continuous, Z daily)
```

### Expected Logs (if working):
```
🔍 Looking for daily missions between Tue Oct 21 2025 00:00:00 GMT+0300 and Tue Oct 21 2025 23:59:59 GMT+0300
📋 Found 3 daily missions for today
🔍 getUserMissions - Looking for missions between Tue Oct 21 2025 00:00:00 GMT+0300 and Tue Oct 21 2025 23:59:59 GMT+0300
📋 getUserMissions - Found 10 total missions (7 continuous, 3 daily)
```

### If Missions Not Found:
```
🔍 Looking for daily missions between [DATE] and [DATE]
📋 Found 0 daily missions for today  ❌ PROBLEM!
```

## Test After Deployment

1. **Watch an ad** from your app
2. **Fetch missions**: `GET /api/missions`
3. **Check response** - should show:
   - ✅ Daily progress incrementing
   - ✅ Progress > 0

4. **Check logs** for the debug messages

## If Still Showing 0

If progress is still 0 after deployment, check:

1. **Are the logs showing the missions are found?**
   - If YES: The issue is in the response formatting
   - If NO: The issue is in the mission query

2. **Check the database directly**:
```bash
ssh root@srv777326
cd /home/tixly/tixly-backend

npx ts-node -e "
import { PrismaClient } from '@prisma/client';
import { startOfDay, endOfDay } from 'date-fns';
const prisma = new PrismaClient();

async function check() {
  const today = startOfDay(new Date());
  const endToday = endOfDay(new Date());
  
  console.log('Today: ' + today);
  console.log('End Today: ' + endToday);
  
  const missions = await prisma.mission.findMany({
    where: {
      type: 'DAILY',
      expiresAt: { gte: today, lte: endToday }
    }
  });
  
  console.log('Found ' + missions.length + ' daily missions');
  missions.forEach(m => {
    console.log('  - ' + m.title + ' expires at ' + m.expiresAt);
  });
  
  await prisma.\$disconnect();
}

check();
"
```

## Quick Deploy Command

```bash
ssh root@srv777326 && \
cd /home/tixly/tixly-backend && \
git pull origin main && \
npm run build && \
pm2 restart tixly-be && \
sleep 2 && \
pm2 logs tixly-be --lines 50
```

---

**Status**: Ready to debug ✅

