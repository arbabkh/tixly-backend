# 📊 Comprehensive Logging Guide - Ad Watching & Mission Progress

## What I Added

I added detailed logging at every step of the ad watching and mission progress flow:

1. **watchAd endpoint** - Logs when user watches an ad
2. **updateDailyStats** - Logs daily stats updates
3. **updateMissionProgress** - Logs mission progress updates
4. **Mission loop** - Logs each mission being checked and updated

---

## Deploy Steps

```bash
ssh root@srv777326
cd /home/tixly/tixly-backend

# Pull latest code
git pull origin main

# Verify latest commit
git log --oneline -1
# Should show: 6153800 Add comprehensive logging for ad watching and mission progress updates

# Rebuild
npm run build

# Restart
pm2 restart tixly-be

# Watch logs
pm2 logs tixly-be --lines 200
```

---

## Expected Log Flow

When a user watches an ad, you should see this log sequence:

### 1. Ad Watch Endpoint
```
📺 [watchAd] User 7c80356d-ff84-46ea-992e-b9982ce2e326 is watching an ad
✅ [watchAd] AdView created: [id]
✅ [watchAd] Ticket created: [id] with source: AD_WATCH
✅ [watchAd] User stats updated - totalAdsWatched: 5
📋 [watchAd] Calling MissionHooks.onAdWatched(7c80356d-ff84-46ea-992e-b9982ce2e326)
✅ [watchAd] Mission progress updated
```

### 2. Daily Stats Update
```
📊 [updateDailyStats] Updating stats for user 7c80356d-ff84-46ea-992e-b9982ce2e326, action: WATCH_ADS
✅ [updateDailyStats] Found existing daily stats - adsWatchedToday: 4
📈 [updateDailyStats] Incrementing adsWatchedToday: 4 → 5
✅ [updateDailyStats] Daily stats updated successfully
```

### 3. Mission Progress Update
```
🎯 [updateMissionProgress] Starting for user 7c80356d-ff84-46ea-992e-b9982ce2e326 with action: WATCH_ADS
📊 [updateMissionProgress] Updating daily stats for WATCH_ADS
📊 [updateMissionProgress] Daily stats - adsWatchedToday: 5
🔍 [updateMissionProgress] Fetching active missions for user 7c80356d-ff84-46ea-992e-b9982ce2e326
📋 [updateMissionProgress] Found 3 active missions

  📌 Mission: Daily Ad Watcher - Tue Oct 21 2025
     Type: DAILY, Action: WATCH_ADS
     Current Progress: 4/10
     ✅ Action matches! (WATCH_ADS)
     📈 DAILY: Setting progress to adsWatchedToday (5)
     💾 Updating: progress 4 → 5, lifetime 0 → 0
     ✅ Mission progress updated!

  📌 Mission: Daily Streak Keeper - Tue Oct 21 2025
     Type: DAILY, Action: MAINTAIN_STREAK
     Current Progress: 0/3
     ❌ Action doesn't match (mission: MAINTAIN_STREAK, action: WATCH_ADS)

  📌 Mission: Daily Recruiter - Tue Oct 21 2025
     Type: DAILY, Action: INVITE
     Current Progress: 0/1
     ❌ Action doesn't match (mission: INVITE, action: WATCH_ADS)
```

---

## What to Look For

### ✅ If Everything is Working

You should see:
- `✅ [watchAd] Ticket created` - Ticket is being created
- `📈 [updateDailyStats] Incrementing adsWatchedToday` - Daily stats are being updated
- `💾 Updating: progress X → Y` - Mission progress is being updated
- `✅ Mission progress updated!` - Update was successful

### ❌ If Something is Wrong

**If you see**: `❌ Action doesn't match (mission: WATCH_ADS, action: WATCH_ADS)`
- This means the mission action doesn't match the action being performed
- Check if mission.action is being set correctly

**If you see**: `⏭️ No change needed (progress already at X)`
- Progress is already at that value, no update needed
- This is normal if progress hasn't changed

**If you see**: `⚠️ No daily stats found for today, returning`
- Daily stats weren't created
- Check if updateDailyStats is being called

---

## Test Steps

1. **Watch an ad** from your app
2. **Check logs** for the complete flow
3. **Fetch missions**: `GET /api/missions`
4. **Verify progress** is incrementing

---

## Quick Deploy Command

```bash
ssh root@srv777326 && \
cd /home/tixly/tixly-backend && \
git pull origin main && \
npm run build && \
pm2 restart tixly-be && \
sleep 2 && \
pm2 logs tixly-be --lines 200
```

---

**Status**: Ready to debug with comprehensive logging ✅

