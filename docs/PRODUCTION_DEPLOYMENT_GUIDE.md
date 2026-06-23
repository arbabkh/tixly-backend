# 🎰 Jackpot Machine - Production Deployment Guide (Updated) - Missions System

## ⚠️ IMPORTANT: Database Migrations Required

**YES, you MUST run Prisma migrations on the production server!**

The schema changes include:
- ✅ Added `lifetimeProgress` field to `UserMissionProgress`
- ✅ Added `roomType` field to `Mission`
- ✅ Created `RoomType` enum

Without these migrations, the application will fail when trying to access these fields.

---

## 🚀 Production Deployment Steps

### Step 1: SSH into Production Server
```bash
ssh your-prod-server

# Navigate to app directory
cd /path/to/tixly-backend
```

### Step 2: Pull Latest Code
```bash
git pull origin main
```

### Step 3: Install Dependencies
```bash
npm install
```

### Step 4: **RUN PRISMA MIGRATIONS** ⚠️ CRITICAL
```bash
# Option A: Deploy migrations (recommended for production)
npx prisma migrate deploy

# Option B: If you need to see what will be applied
npx prisma migrate status
```

**Expected Output**:
```
Applying migration `add_lifetime_progress_and_room_type`

✅ Successfully applied 1 migration
```

### Step 5: Build the Application
```bash
npm run build
```

### Step 6: Restart the Server
```bash
# If using PM2
pm2 restart tixly-be

# If using systemd
sudo systemctl restart tixly-backend

# If using Docker
docker-compose restart backend
```

### Step 7: Verify Deployment
```bash
# Check logs
tail -f logs/app.log

# Test endpoint
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Expected: Should return all missions with new fields
```

---

## 📋 Migration Details

### What Gets Added to Database

**UserMissionProgress Table**:
```sql
ALTER TABLE "UserMissionProgress" ADD COLUMN "lifetimeProgress" INTEGER NOT NULL DEFAULT 0;
```

**Mission Table**:
```sql
ALTER TABLE "Mission" ADD COLUMN "roomType" TEXT;
```

**New Enum Type**:
```sql
CREATE TYPE "RoomType" AS ENUM ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'ANY');
```

### Data Safety
✅ No data loss
✅ Existing data preserved
✅ New fields have default values
✅ Reversible if needed

---

## ✅ Verification Checklist

After deployment, verify:

- [ ] Migrations applied successfully
- [ ] Build completed without errors
- [ ] Server started without errors
- [ ] Cron jobs scheduled (check logs)
- [ ] `/api/missions` endpoint returns all missions
- [ ] Response includes `lifetimeProgress` field
- [ ] Response includes `roomType` field
- [ ] Response includes status flags (`isAvailable`, `isInProgress`, etc.)
- [ ] Daily reset cron job runs at 00:00 UTC
- [ ] No errors in application logs

---

## 🔍 Testing in Production

### Test 1: Get All Missions
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq .
```

**Expected Response**:
```json
{
  "continuous": {
    "adWatching": [...],
    "roomEntry": [...]
  },
  "daily": [...]
}
```

### Test 2: Check New Fields
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.adWatching[0]'
```

**Expected Fields**:
- `lifetimeProgress` ✅
- `isAvailable` ✅
- `isInProgress` ✅
- `isCompleted` ✅
- `isClaimed` ✅

### Test 3: Check Room Type
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.roomEntry[0]'
```

**Expected**:
- `roomType: "BRONZE"` (or SILVER, GOLD, PLATINUM)

---

## 🆘 Troubleshooting

### Issue: Migration Fails
```bash
# Check migration status
npx prisma migrate status

# If stuck, resolve manually
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type

# Then try again
npx prisma migrate deploy
```

### Issue: Application Won't Start
```bash
# Check for errors
npm run build

# Check logs
tail -f logs/app.log

# Verify database connection
npx prisma db push
```

### Issue: Endpoint Returns Old Response
```bash
# Restart server
pm2 restart tixly-be

# Clear cache if applicable
redis-cli FLUSHALL

# Verify migrations applied
npx prisma migrate status
```

### Issue: Cron Jobs Not Running
```bash
# Check logs for cron startup
tail -f logs/app.log | grep "Cron"

# Verify timezone is UTC
date

# Restart server
pm2 restart tixly-be
```

---

## 📊 Monitoring After Deployment

### First Hour
- [ ] Check application logs for errors
- [ ] Monitor CPU and memory usage
- [ ] Verify cron jobs are scheduled
- [ ] Test endpoints manually

### First Day
- [ ] Monitor mission completion rates
- [ ] Check for any database errors
- [ ] Verify daily reset at 00:00 UTC
- [ ] Monitor user feedback

### First Week
- [ ] Analyze mission statistics
- [ ] Check user engagement metrics
- [ ] Monitor system performance
- [ ] Review error logs

---

## 🔄 Rollback Plan

If critical issues occur:

### Step 1: Stop Server
```bash
pm2 stop tixly-be
```

### Step 2: Revert Code
```bash
git revert HEAD
npm run build
```

### Step 3: Revert Database (if needed)
```bash
# This will rollback the migration
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type
```

### Step 4: Restart
```bash
pm2 start dist/server.js --name tixly-be
```

**Estimated Time**: < 5 minutes

---

## 📝 Deployment Checklist

### Pre-Deployment
- [ ] Code pushed to main branch
- [ ] All tests passing locally
- [ ] Build successful locally
- [ ] Database backup created
- [ ] Rollback plan documented

### Deployment
- [ ] SSH into production server
- [ ] Pull latest code
- [ ] Install dependencies
- [ ] Run Prisma migrations ⚠️ CRITICAL
- [ ] Build application
- [ ] Restart server
- [ ] Verify deployment

### Post-Deployment
- [ ] Check application logs
- [ ] Test endpoints
- [ ] Monitor metrics
- [ ] Verify cron jobs
- [ ] Check user feedback

---

## 📞 Support

### Quick Commands
```bash
# Check migration status
npx prisma migrate status

# View pending migrations
npx prisma migrate diff --from-empty --script

# Apply migrations
npx prisma migrate deploy

# Restart server
pm2 restart tixly-be

# View logs
tail -f logs/app.log

# Test endpoint
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Documentation
- **QUICK_START_GUIDE.md** - Getting started
- **CRON_JOB_UPDATES.md** - Cron job details
- **MISSIONS_QUICK_REFERENCE.md** - API reference

---

## ✅ Summary

**YES, you MUST run Prisma migrations on production!**

```bash
# On production server:
cd /path/to/tixly-backend
git pull origin main
npm install
npx prisma migrate deploy  # ⚠️ CRITICAL
npm run build
pm2 restart tixly-be
```

The migrations are safe and reversible. They add new fields with default values, so no data will be lost.

---

**Last Updated**: October 21, 2025
**Status**: ✅ Ready for Production Deployment
**Critical Step**: Run `npx prisma migrate deploy` on production server

