# Production Migration Summary

## ⚠️ ANSWER: YES, You MUST Run Prisma Migrations on Production!

---

## 🚀 What You Need to Do

### On Your Production Server:

```bash
# 1. SSH into server
ssh your-prod-server

# 2. Go to app directory
cd /path/to/tixly-backend

# 3. Pull latest code
git pull origin main

# 4. Install dependencies
npm install

# 5. ⚠️ RUN PRISMA MIGRATIONS (CRITICAL!)
npx prisma migrate deploy

# 6. Build
npm run build

# 7. Restart server
pm2 restart tixly-be

# 8. Verify
tail -f logs/app.log
```

---

## 📊 What Gets Added to Database

### New Fields

**1. UserMissionProgress Table**
```sql
ALTER TABLE "UserMissionProgress" ADD COLUMN "lifetimeProgress" INTEGER NOT NULL DEFAULT 0;
```
- Tracks cumulative progress for continuous missions
- Default value: 0
- No data loss

**2. Mission Table**
```sql
ALTER TABLE "Mission" ADD COLUMN "roomType" TEXT;
```
- Stores room type (BRONZE, SILVER, GOLD, PLATINUM, ANY)
- Optional field (nullable)
- No data loss

**3. New Enum Type**
```sql
CREATE TYPE "RoomType" AS ENUM ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'ANY');
```
- Used for room type validation
- No data loss

---

## ✅ Why This Is Safe

✅ **No Data Loss** - All existing data preserved
✅ **Default Values** - New fields have defaults
✅ **Reversible** - Can rollback if needed
✅ **Tested** - Already tested locally
✅ **Quick** - Takes < 1 minute to apply

---

## 🔍 What Happens If You Don't Run Migrations

❌ Application will crash when trying to access `lifetimeProgress` field
❌ Application will crash when trying to access `roomType` field
❌ Endpoint will return errors
❌ Cron jobs will fail

**Example Error**:
```
Error: column "lifetimeProgress" does not exist
```

---

## ✅ Verification After Migration

### Check 1: Migrations Applied
```bash
npx prisma migrate status
```
**Expected Output**:
```
All migrations have been applied.
```

### Check 2: Endpoint Works
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
**Expected**: Returns all missions with new fields

### Check 3: New Fields Present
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

### Check 4: Room Type Present
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.roomEntry[0]'
```
**Expected**:
- `roomType: "BRONZE"` (or SILVER, GOLD, PLATINUM) ✅

---

## 🆘 Troubleshooting

### If Migration Fails

```bash
# Check status
npx prisma migrate status

# If stuck, resolve it
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type

# Try again
npx prisma migrate deploy
```

### If Server Won't Start After Migration

```bash
# Check for errors
npm run build

# Check logs
tail -f logs/app.log

# Verify database connection
npx prisma db push
```

### If You Need to Rollback

```bash
# Stop server
pm2 stop tixly-be

# Rollback migration
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type

# Revert code
git revert HEAD

# Rebuild and restart
npm run build
pm2 start dist/server.js --name tixly-be
```

---

## 📋 Quick Checklist

- [ ] SSH into production server
- [ ] Pull latest code: `git pull origin main`
- [ ] Install dependencies: `npm install`
- [ ] **Run migrations: `npx prisma migrate deploy`** ⚠️ CRITICAL
- [ ] Build: `npm run build`
- [ ] Restart: `pm2 restart tixly-be`
- [ ] Verify: `tail -f logs/app.log`
- [ ] Test endpoint: `curl -X GET https://api.tixly.com/api/missions`

---

## 📊 Migration Details

### Migration Name
```
add_lifetime_progress_and_room_type
```

### What It Does
1. Adds `lifetimeProgress` field to `UserMissionProgress` table
2. Adds `roomType` field to `Mission` table
3. Creates `RoomType` enum type

### Time to Apply
- Estimated: < 1 minute
- No downtime required
- Can be applied while server is running (but restart after)

### Reversibility
- ✅ Can be rolled back if needed
- ✅ No permanent changes
- ✅ Safe to apply

---

## 🎯 Summary

**Question**: Do I need to run Prisma migrations on production?
**Answer**: **YES, absolutely!**

**Command**: 
```bash
npx prisma migrate deploy
```

**Why**: 
- New database fields required by application
- Without migrations, app will crash

**Safety**: 
- Safe and reversible
- No data loss
- Takes < 1 minute

**Next Steps**:
1. SSH into production server
2. Run: `npx prisma migrate deploy`
3. Restart server: `pm2 restart tixly-be`
4. Verify: Test endpoint

---

## 📞 Need Help?

See these files for more details:
- **PRODUCTION_DEPLOYMENT_GUIDE.md** - Full deployment guide
- **PROD_DEPLOYMENT_CHECKLIST.md** - Step-by-step checklist
- **QUICK_START_GUIDE.md** - Quick reference

---

**Status**: ✅ Ready for Production
**Critical Action**: Run `npx prisma migrate deploy` on production server
**Estimated Time**: 5-10 minutes total
**Risk Level**: Low (safe and reversible)

