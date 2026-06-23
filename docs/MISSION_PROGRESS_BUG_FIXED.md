# 🎯 MISSION PROGRESS BUG - FOUND AND FIXED!

## 🐛 The Bug

**You were using**: `POST /api/user/ad-view` endpoint

**The Problem**: This endpoint was NOT calling `MissionHooks.onAdWatched()`, so mission progress was never being updated!

---

## 🔍 Root Cause

There are **TWO endpoints** for watching ads:

### 1. `POST /api/tickets/watch` ✅ (Correct)
- Creates AdView
- Creates Ticket
- Updates user stats
- **Calls MissionHooks.onAdWatched()** ✅
- Updates mission progress ✅

### 2. `POST /api/user/ad-view` ❌ (Broken)
- Creates AdView
- Creates Ticket
- **Does NOT call MissionHooks.onAdWatched()** ❌
- Mission progress NOT updated ❌

---

## ✅ The Fix

I added the missing `MissionHooks.onAdWatched()` call to the `createAdViewAndReward` endpoint.

**Changes Made**:
1. Imported `MissionHooks` in users controller
2. Added `MissionHooks.onAdWatched(userId)` call
3. Added comprehensive logging
4. Changed ticket source from `SIGNUP_BONUS` to `AD_WATCH`
5. Added user stats update (totalAdsWatched, totalTicketsEarned)

---

## 📊 How Mission Progress is Calculated

### For DAILY Missions:
```
progress = adsWatchedToday (from UserDailyStats table)
```

Example:
- Watch ad 1 → adsWatchedToday = 1 → progress = 1/10
- Watch ad 2 → adsWatchedToday = 2 → progress = 2/10
- Watch ad 3 → adsWatchedToday = 3 → progress = 3/10

### For CONTINUOUS Missions:
```
lifetimeProgress = lifetimeProgress + 1 (increments by 1 each ad)
progress = lifetimeProgress
```

Example:
- Watch ad 1 → lifetimeProgress = 1 → progress = 1/3
- Watch ad 2 → lifetimeProgress = 2 → progress = 2/3
- Watch ad 3 → lifetimeProgress = 3 → progress = 3/3 (COMPLETED!)

---

## 🚀 Deploy to Production

```bash
ssh root@srv777326
cd /home/tixly/tixly-backend

# Pull latest code
git pull origin main

# Verify latest commit
git log --oneline -1
# Should show: 472989c FIX: Add mission progress update to createAdViewAndReward endpoint

# Rebuild
npm run build

# Restart
pm2 restart tixly-be

# Watch logs
pm2 logs tixly-be --lines 200
```

---

## 🧪 Test the Fix

1. **Watch an ad** using `POST /api/user/ad-view`
2. **Check logs** - you should see:
   ```
   📺 [createAdViewAndReward] User X is watching an ad
   ✅ [createAdViewAndReward] AdView created: [id]
   ✅ [createAdViewAndReward] Ticket created: [id] with source: AD_WATCH
   ✅ [createAdViewAndReward] User stats updated - totalAdsWatched: X
   📋 [createAdViewAndReward] Calling MissionHooks.onAdWatched(userId)
   ✅ [createAdViewAndReward] Mission progress updated
   ```

3. **Fetch missions**: `GET /api/missions`
4. **Verify progress** is now incrementing!

---

## 📋 Expected Response After Fix

```json
{
  "daily": [
    {
      "title": "Daily Ad Watcher - Tue Oct 21 2025",
      "target": 10,
      "progress": 1,           // ✅ Now shows correct progress!
      "lifetimeProgress": 0,
      "isInProgress": true,
      "isCompleted": false
    }
  ]
}
```

---

## 🎯 Summary

| Item | Status |
|------|--------|
| Bug identified | ✅ Yes |
| Root cause found | ✅ Yes |
| Fix implemented | ✅ Yes |
| Code committed | ✅ Yes |
| Ready for production | ✅ Yes |

---

**Status**: ✅ **BUG FIXED AND READY FOR PRODUCTION**

**Commit**: `472989c`

