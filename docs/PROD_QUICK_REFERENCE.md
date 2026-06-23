# Production Quick Reference

## ⚠️ ANSWER: YES - Run Migrations on Production!

---

## 🚀 One-Liner Commands

```bash
# SSH to server
ssh your-prod-server

# Go to app directory
cd /path/to/tixly-backend

# Pull, install, migrate, build, restart
git pull origin main && npm install && npx prisma migrate deploy && npm run build && pm2 restart tixly-be

# Verify
tail -f logs/app.log
```

---

## 📋 Step-by-Step

```bash
# 1. SSH
ssh your-prod-server

# 2. Navigate
cd /path/to/tixly-backend

# 3. Pull code
git pull origin main

# 4. Install
npm install

# 5. ⚠️ MIGRATE (CRITICAL!)
npx prisma migrate deploy

# 6. Build
npm run build

# 7. Restart
pm2 restart tixly-be

# 8. Check
tail -f logs/app.log
```

---

## ✅ Verification

```bash
# Check migrations applied
npx prisma migrate status

# Test endpoint
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Check logs
tail -f logs/app.log

# Look for:
# ✅ "All migrations have been applied"
# ✅ "🚀 Starting Tixly Backend Cron Jobs..."
# ✅ "✅ All cron jobs scheduled successfully!"
```

---

## 🆘 If Something Goes Wrong

```bash
# Check status
npx prisma migrate status

# Rollback if needed
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type

# Restart server
pm2 restart tixly-be

# Check logs
tail -f logs/app.log
```

---

## 📊 What Gets Added

| Item | Type | Details |
|------|------|---------|
| `lifetimeProgress` | Field | Added to UserMissionProgress table |
| `roomType` | Field | Added to Mission table |
| `RoomType` | Enum | New enum type (BRONZE, SILVER, GOLD, PLATINUM, ANY) |

---

## ✅ Success Indicators

After running migrations, you should see:

```
✅ All migrations have been applied.
✅ 🚀 Starting Tixly Backend Cron Jobs...
✅ ✅ All cron jobs scheduled successfully!
```

---

## 🎯 Critical Points

1. **YES** - You MUST run migrations
2. **Safe** - No data loss, reversible
3. **Quick** - Takes < 1 minute
4. **Command**: `npx prisma migrate deploy`
5. **Then**: `pm2 restart tixly-be`

---

## 📞 Files for More Info

- **PRODUCTION_MIGRATION_SUMMARY.md** - Detailed summary
- **PRODUCTION_DEPLOYMENT_GUIDE.md** - Full guide
- **PROD_DEPLOYMENT_CHECKLIST.md** - Step-by-step checklist

---

**Status**: ✅ Ready
**Action**: Run migrations on production
**Time**: 5-10 minutes
**Risk**: Low (safe and reversible)

