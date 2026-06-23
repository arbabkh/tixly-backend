# Cron Jobs Update - October 9, 2025

## 🔄 Summary of Changes

### **Problem**
- Old cron jobs were creating daily lotteries and running lottery draws
- Lottery system has been removed from the business model
- Need to focus on mission-based engagement instead

### **Solution**
- ✅ Removed all lottery-related cron jobs
- ✅ Kept and optimized mission-related cron jobs
- ✅ Updated daily missions to fit the new ticket economy
- ✅ Cleaned up obsolete code references

---

## 📅 New Cron Job Schedule

### **Active Cron Jobs**

| Time | Job | Description |
|------|-----|-------------|
| **00:00 UTC Daily** | Mission Reset & Generation | Resets daily mission progress and generates new daily missions for all users |
| **01:00 UTC Sunday** | Weekly Maintenance | Performs weekly cleanup tasks (optional maintenance) |
| **Every Hour** | Health Check | Logs system health status |

---

## 🎯 Updated Daily Missions

### **Old Daily Missions** (Removed)
❌ Join 2 bronze rooms (lottery-based)

### **New Daily Missions** (Active)

1. **🎬 Daily Ad Watcher**
   - Action: `WATCH_ADS`
   - Target: Watch 10 ads
   - Reward: **+10 bonus tickets** (on top of the 10 from watching)
   - Total: User earns 20 tickets (10 from ads + 10 bonus)

2. **🔥 Daily Streak Keeper**
   - Action: `MAINTAIN_STREAK`
   - Target: Maintain 3-day login streak
   - Reward: **+15 tickets**
   - Encourages daily engagement

3. **👥 Daily Recruiter**
   - Action: `INVITE`
   - Target: Invite 1 friend
   - Reward: **+50 tickets**
   - Strong incentive for user growth

---

## 🗑️ Removed Components

### **Lottery Cron Jobs (Deleted)**
- ❌ Create Daily Lotteries (00:05 UTC)
- ❌ Bronze Lottery Draws (4x daily)
- ❌ Silver Lottery Draw (1x daily)
- ❌ Gold Lottery Draw (1x weekly)
- ❌ Platinum Lottery Draw (1x monthly)

### **Files Still Present** (Can be deleted later)
- `src/jobs/drawScheduler.ts` - No longer called
- `src/jobs/lotteryCreator.ts` - No longer called
- `src/jobs/dailyMissionAssigner.ts` - Marked as obsolete

---

## 🔧 Technical Details

### **File Modified**: `src/jobs/cron.ts`

**Removed Imports**:
```typescript
// Old (removed)
import { runDrawScheduler } from './drawScheduler';
import { runLotteryCreator } from './lotteryCreator';
```

**Kept Imports**:
```typescript
// Current (active)
import { generateDailyMissions } from './missionSeeder';
import { MissionsService } from '../services/missionsService';
```

### **File Modified**: `src/jobs/missionSeeder.ts`

**Updated Daily Missions**:
- Changed from lottery room missions to streak-based missions
- Increased ticket rewards to match new economy
- Focused on watch ads → earn tickets → claim packages flow

---

## 🎮 Mission System Architecture

### **Mission Types**

1. **CONTINUOUS Missions**
   - Ad watching ladder (3, 5, 10, 20, 50, 100, 200 ads)
   - Room entry ladder (kept for backwards compatibility, but no longer actively used)
   - These persist and track lifetime progress

2. **DAILY Missions**
   - Reset every day at 00:00 UTC
   - 3 missions generated: Ad Watcher, Streak Keeper, Recruiter
   - Progress resets daily

3. **WEEKLY Missions**
   - Reset every Monday at 00:05 UTC (if implemented)
   - Currently placeholder for future expansion

### **Mission Flow**

```
User performs action (watch ad, login, refer)
    ↓
MissionHooks.onAdWatched(userId) / onFriendInvited(userId)
    ↓
MissionsService.updateMissionProgress(userId, action)
    ↓
Check if mission target reached
    ↓
If completed → Award tickets/gems → Mark mission as completed
    ↓
User claims reward
```

---

## 📊 Ticket Economy Integration

### **How Missions Fit Into the Economy**

1. **User watches 10 ads**
   - Earns 10 tickets from ad watching
   - Completes "Daily Ad Watcher" mission
   - Earns +10 bonus tickets
   - **Total: 20 tickets**

2. **User maintains streak**
   - Logs in 3 days in a row
   - Completes "Daily Streak Keeper" mission
   - Earns +15 tickets

3. **User invites friend**
   - Friend signs up with referral code
   - Completes "Daily Recruiter" mission
   - Earns +50 tickets

4. **User accumulates tickets → Claims gift card packages**
   - $5 package = 1,250 tickets
   - $10 package = 2,400 tickets
   - $20 package = 5,600 tickets
   - $50 package = 10,500 tickets
   - $100 package = 19,500 tickets

---

## 🚀 Deployment Status

### **What's Working**
- ✅ Daily mission reset at 00:00 UTC
- ✅ Daily mission generation (3 missions per day)
- ✅ Weekly maintenance placeholder
- ✅ Hourly health checks
- ✅ Mission progress tracking on ad watch
- ✅ Mission progress tracking on referrals
- ✅ Badge progress updates

### **What's Removed**
- ✅ All lottery creation jobs
- ✅ All lottery draw jobs
- ✅ Lottery room missions

### **Build & Deploy**
- ✅ TypeScript compilation successful
- ✅ Server restarted with new configuration
- ✅ Cron jobs initialized and scheduled
- ✅ Console logs show updated schedule

---

## 🧪 Testing Recommendations

### **Manual Testing**

1. **Test Daily Mission Generation**
   ```bash
   # In backend directory
   npm run test:cron
   # Or manually trigger
   node -e "require('./dist/jobs/missionSeeder').generateDailyMissions()"
   ```

2. **Test Mission Progress**
   - User watches 10 ads → Check if "Daily Ad Watcher" progresses
   - User logs in 3 days → Check if "Daily Streak Keeper" completes
   - User refers friend → Check if "Daily Recruiter" completes

3. **Check Cron Schedule**
   ```bash
   pm2 logs coraffle-be --lines 50 | grep "Cron"
   ```

### **Expected Console Output**
```
🚀 Starting Tixly Backend Cron Jobs...
✅ All cron jobs scheduled successfully!
📅 Schedule Summary:
   🌅 00:00 UTC - Daily Mission Reset & Generation
   🧹 01:00 UTC (Sunday) - Weekly Maintenance
   💓 Every hour - Health Check

💡 Lottery system removed - focusing on ad-watch → ticket → gift card flow
```

---

## 📝 Future Enhancements

### **Potential Additions**

1. **Weekly Missions**
   - Longer-term goals (e.g., watch 100 ads in a week)
   - Higher rewards (e.g., +200 tickets, +$5 gift card)
   - Reset every Monday

2. **Special Event Missions**
   - Holiday bonuses
   - Limited-time challenges
   - Seasonal campaigns

3. **Achievement Missions**
   - Milestone-based rewards
   - One-time completion
   - Integrated with badge system

4. **Social Missions**
   - Share on social media
   - Join community Discord
   - Rate the app

---

## 🔍 Monitoring

### **What to Monitor**

1. **Cron Job Execution**
   - Check logs at 00:00 UTC daily
   - Verify mission generation succeeds
   - Monitor for errors in PM2 logs

2. **Mission Completion Rates**
   - Track how many users complete daily missions
   - Adjust rewards if completion rate is too low/high

3. **Server Performance**
   - Monitor memory usage during cron execution
   - Check database query performance

### **Commands**
```bash
# Check cron logs
pm2 logs coraffle-be --lines 100 | grep "Mission"

# Check server status
pm2 status

# Monitor real-time
pm2 monit
```

---

## ✅ Checklist

- [x] Removed lottery cron jobs from `cron.ts`
- [x] Updated daily missions in `missionSeeder.ts`
- [x] Removed obsolete imports
- [x] Updated console log outputs
- [x] Built and deployed successfully
- [x] Server restarted with new configuration
- [x] Cron jobs initialized correctly
- [x] Documentation created

---

**Status**: ✅ **DEPLOYED & ACTIVE**  
**Last Updated**: October 9, 2025  
**Next Review**: Monitor at next 00:00 UTC reset
