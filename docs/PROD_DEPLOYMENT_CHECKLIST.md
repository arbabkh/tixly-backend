# Production Deployment Checklist

## ⚠️ CRITICAL: Database Migrations Required

**YES - You MUST run Prisma migrations on production!**

---

## 🚀 Quick Deployment Steps

### On Production Server:

```bash
# 1. SSH into server
ssh your-prod-server

# 2. Navigate to app
cd /path/to/tixly-backend

# 3. Pull latest code
git pull origin main

# 4. Install dependencies
npm install

# 5. ⚠️ RUN MIGRATIONS (CRITICAL)
npx prisma migrate deploy

# 6. Build
npm run build

# 7. Restart server
pm2 restart tixly-be

# 8. Verify
tail -f logs/app.log
```

---

## ✅ Pre-Deployment Checklist

- [ ] Code committed and pushed to main
- [ ] All tests passing locally
- [ ] Build successful locally
- [ ] Database backup created
- [ ] Rollback plan ready

---

## 📋 Deployment Checklist

### Step 1: SSH & Pull Code
- [ ] SSH into production server
- [ ] Navigate to app directory
- [ ] Pull latest code: `git pull origin main`

### Step 2: Install & Migrate
- [ ] Install dependencies: `npm install`
- [ ] **Run migrations: `npx prisma migrate deploy`** ⚠️ CRITICAL
- [ ] Verify migrations applied: `npx prisma migrate status`

### Step 3: Build & Restart
- [ ] Build: `npm run build`
- [ ] Restart server: `pm2 restart tixly-be`
- [ ] Wait 10 seconds for startup

### Step 4: Verify
- [ ] Check logs: `tail -f logs/app.log`
- [ ] Look for: "🚀 Starting Tixly Backend Cron Jobs..."
- [ ] Look for: "✅ All cron jobs scheduled successfully!"

---

## 🧪 Post-Deployment Tests

### Test 1: Endpoint Works
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
- [ ] Returns 200 OK
- [ ] Returns all missions (not just 3)

### Test 2: New Fields Present
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.adWatching[0]'
```
- [ ] Has `lifetimeProgress` field
- [ ] Has `isAvailable` field
- [ ] Has `isInProgress` field
- [ ] Has `isCompleted` field
- [ ] Has `isClaimed` field

### Test 3: Room Type Present
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.roomEntry[0]'
```
- [ ] Has `roomType` field
- [ ] Value is BRONZE, SILVER, GOLD, or PLATINUM

### Test 4: Cron Jobs Running
```bash
tail -f logs/app.log | grep "Cron\|Health Check"
```
- [ ] See health check messages every hour
- [ ] See daily reset at 00:00 UTC

---

## 📊 Monitoring Checklist

### First Hour
- [ ] No errors in logs
- [ ] CPU usage normal
- [ ] Memory usage normal
- [ ] Endpoints responding

### First Day
- [ ] Mission completion working
- [ ] Progress tracking working
- [ ] Daily reset executed at 00:00 UTC
- [ ] No database errors

### First Week
- [ ] User engagement metrics positive
- [ ] No performance issues
- [ ] All cron jobs running
- [ ] User feedback positive

---

## 🆘 If Something Goes Wrong

### Issue: Migration Fails
```bash
npx prisma migrate status
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type
npx prisma migrate deploy
```

### Issue: Server Won't Start
```bash
npm run build
tail -f logs/app.log
# Check for errors
```

### Issue: Endpoint Returns Old Response
```bash
pm2 restart tixly-be
# Wait 10 seconds
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Issue: Need to Rollback
```bash
pm2 stop tixly-be
git revert HEAD
npm run build
npx prisma migrate resolve --rolled-back add_lifetime_progress_and_room_type
pm2 start dist/server.js --name tixly-be
```

---

## 📝 What Changed

### Database Schema
- ✅ Added `lifetimeProgress` to `UserMissionProgress`
- ✅ Added `roomType` to `Mission`
- ✅ Created `RoomType` enum

### Application Code
- ✅ Fixed progress tracking
- ✅ Fixed mission visibility
- ✅ Fixed room type matching
- ✅ Enhanced cron job
- ✅ Fixed dependencies

### No Data Loss
- ✅ All existing data preserved
- ✅ New fields have default values
- ✅ Reversible if needed

---

## 🎯 Success Criteria

After deployment, verify:

- [ ] Build successful
- [ ] Migrations applied
- [ ] Server started
- [ ] Cron jobs scheduled
- [ ] Endpoint returns all missions
- [ ] New fields present
- [ ] No errors in logs
- [ ] Tests passing

---

## 📞 Quick Reference

### Critical Command
```bash
npx prisma migrate deploy
```

### Verify Migrations
```bash
npx prisma migrate status
```

### Restart Server
```bash
pm2 restart tixly-be
```

### Check Logs
```bash
tail -f logs/app.log
```

### Test Endpoint
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## ✅ Final Checklist

- [ ] Migrations applied: `npx prisma migrate deploy`
- [ ] Build successful: `npm run build`
- [ ] Server restarted: `pm2 restart tixly-be`
- [ ] Logs checked: `tail -f logs/app.log`
- [ ] Endpoint tested: `curl -X GET https://api.tixly.com/api/missions`
- [ ] New fields verified
- [ ] Cron jobs running
- [ ] No errors

---

**Status**: ✅ Ready for Production Deployment
**Critical Step**: Run `npx prisma migrate deploy` on production server
**Estimated Time**: 5-10 minutes
**Risk Level**: Low (migrations are safe and reversible)

