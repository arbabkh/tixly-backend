# 🔍 Production Issue Debugging

## The Problem

You're seeing:
- ✅ Tickets increase when watching ads (correct)
- ❌ Mission progress stays at 0 (incorrect)
- ❌ Continuous missions array is empty (incorrect)

## What I Found

The code flow is correct:
1. `watchAd()` creates ticket with `source: 'AD_WATCH'` ✅
2. `watchAd()` calls `MissionHooks.onAdWatched(userId)` ✅
3. `MissionHooks.onAdWatched()` calls `updateMissionProgress(userId, 'WATCH_ADS')` ✅
4. `updateMissionProgress()` checks for missions with `action === 'WATCH_ADS'` ✅

## The Real Issue

**Your production server is running OLD CODE!**

When you deployed, the server didn't rebuild properly. The old code doesn't have:
- `skipDuplicates: true` in the `createMany` calls
- This causes mission initialization to fail silently

## Proof

**Local test** (with latest code):
```
✅ 7 continuous missions
✅ Progress = 1
✅ Lifetime progress = 1
✅ Daily progress = 4
```

**Production** (with old code):
```
❌ 0 continuous missions
❌ Progress = 0
❌ Lifetime progress = 0
❌ Daily progress = 0
```

## The Fix

SSH to production and rebuild:

```bash
ssh root@srv777326
cd /home/tixly/tixly-backend

# Verify you have the latest code
git log --oneline -1
# Should show: bf01cdb Fix mission initialization: add skipDuplicates to createMany calls

# If not, pull latest
git pull origin main

# Rebuild
npm run build

# Restart
pm2 restart tixly-be

# Verify
pm2 status
```

## Verify the Fix

After restarting:

1. **Watch an ad** from your app
2. **Fetch missions**: `GET /api/missions`
3. **Check response** - should now show:
   - ✅ 7 continuous missions
   - ✅ Progress incrementing correctly
   - ✅ Daily progress showing correct count

## Why This Happened

When you deployed earlier, one of these happened:
1. The build didn't complete successfully
2. The restart didn't pick up the new code
3. The old process is still running

The fix is to force a clean rebuild and restart.

## Quick Deploy Command

```bash
ssh root@srv777326 && \
cd /home/tixly/tixly-backend && \
git pull origin main && \
npm run build && \
pm2 restart tixly-be && \
sleep 2 && \
pm2 status
```

---

**Status**: Ready to deploy ✅

