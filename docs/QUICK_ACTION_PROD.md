# Quick Action - Apply Migration on Production NOW

## 🎯 What Happened

**Problem**: Migration didn't apply because the migration file wasn't in git

**Solution**: ✅ Migration file has been created, committed, and pushed!

**Status**: ✅ Ready to apply on production

---

## 🚀 Run This on Production Server NOW

```bash
# SSH to server
ssh root@srv777326

# Go to app
cd /home/tixly/tixly-backend

# Pull latest code (includes migration file)
git pull origin main

# Apply migrations
npx prisma migrate deploy

# Build
npm run build

# Restart
pm2 restart tixly-be

# Verify
tail -f logs/app.log
```

---

## ✅ Expected Output

```
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "tixly", schema "public" at "localhost:5432"

31 migrations found in prisma/migrations

Applying migration `20251021150517_add_lifetime_progress_and_room_type`

✅ Successfully applied 1 migration
```

---

## 🔍 Verify It Worked

```bash
# Check migrations
npx prisma migrate status

# Test endpoint
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Should return all missions with new fields
```

---

## 📊 What Gets Added

1. **RoomType enum** - BRONZE, SILVER, GOLD, PLATINUM, ANY
2. **roomType field** - Added to Mission table
3. **lifetimeProgress field** - Added to UserMissionProgress table
4. **AuditLog table** - For admin audit logging

---

## ✅ Checklist

- [ ] SSH to production
- [ ] `git pull origin main`
- [ ] `npx prisma migrate deploy`
- [ ] `npm run build`
- [ ] `pm2 restart tixly-be`
- [ ] Check logs: `tail -f logs/app.log`
- [ ] Test endpoint
- [ ] Verify new fields present

---

## 📝 Migration Details

**File**: `prisma/migrations/20251021150517_add_lifetime_progress_and_room_type/migration.sql`
**Commit**: `e7f65eb`
**Branch**: `main`
**Status**: ✅ Pushed to GitHub

---

**Status**: ✅ Ready for Production
**Action**: Run commands above on production server
**Time**: 5-10 minutes
**Risk**: Low (safe and reversible)

