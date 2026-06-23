# Apply Migration on Production - NOW IT WILL WORK!

## ✅ Migration File Created and Pushed!

The migration file has been created and committed to git:
- **File**: `prisma/migrations/20251021150517_add_lifetime_progress_and_room_type/migration.sql`
- **Commit**: `e7f65eb`
- **Status**: ✅ Pushed to main branch

---

## 🚀 Now Run This on Production Server

```bash
# 1. SSH to production
ssh your-prod-server

# 2. Navigate to app
cd /path/to/tixly-backend

# 3. Pull latest code (includes migration file)
git pull origin main

# 4. Install dependencies
npm install

# 5. ✅ NOW RUN MIGRATIONS (THIS WILL WORK!)
npx prisma migrate deploy

# 6. Build
npm run build

# 7. Restart server
pm2 restart tixly-be

# 8. Verify
tail -f logs/app.log
```

---

## 📊 What the Migration Does

### Creates RoomType Enum
```sql
CREATE TYPE "RoomType" AS ENUM ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'ANY');
```

### Adds roomType Field to Mission Table
```sql
ALTER TABLE "Mission" ADD COLUMN "roomType" "RoomType";
```

### Adds lifetimeProgress Field to UserMissionProgress Table
```sql
ALTER TABLE "UserMissionProgress" ADD COLUMN "lifetimeProgress" INTEGER NOT NULL DEFAULT 0;
```

### Also Creates AuditLog Table
```sql
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "adminId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
```

---

## ✅ Expected Output

When you run `npx prisma migrate deploy` on production, you should see:

```
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "tixly", schema "public" at "localhost:5432"

31 migrations found in prisma/migrations

Applying migration `20251021150517_add_lifetime_progress_and_room_type`

✅ Successfully applied 1 migration
```

---

## 🔍 Verify After Migration

### Check 1: Migrations Applied
```bash
npx prisma migrate status
```
**Expected**: `All migrations have been applied.`

### Check 2: Test Endpoint
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
**Expected**: Returns all missions with new fields

### Check 3: Check New Fields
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

### Check 4: Check Room Type
```bash
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.continuous.roomEntry[0]'
```
**Expected**:
- `roomType: "BRONZE"` (or SILVER, GOLD, PLATINUM) ✅

---

## 🆘 If It Still Doesn't Work

### Check 1: Verify Git Pull
```bash
git log --oneline -5
```
**Expected**: Should show commit `e7f65eb` with message "Add lifetime progress and room type fields"

### Check 2: Verify Migration File Exists
```bash
ls -la prisma/migrations/20251021150517_add_lifetime_progress_and_room_type/
```
**Expected**: Should show `migration.sql` file

### Check 3: Check Migration Status
```bash
npx prisma migrate status
```
**Expected**: Should show the new migration as pending

### Check 4: Apply Manually
```bash
npx prisma migrate deploy --skip-generate
```

---

## 📋 Complete Steps for Production

```bash
# SSH to server
ssh root@srv777326

# Navigate to app
cd /home/tixly/tixly-backend

# Pull latest code
git pull origin main

# Install dependencies
npm install

# Apply migrations
npx prisma migrate deploy

# Build
npm run build

# Restart server
pm2 restart tixly-be

# Check logs
tail -f logs/app.log

# Test endpoint
curl -X GET https://api.tixly.com/api/missions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## ✅ Why It Will Work Now

**Before**: Migration file didn't exist in git
- ❌ `git pull` didn't get the migration
- ❌ `npx prisma migrate deploy` found no pending migrations

**Now**: Migration file is committed and pushed
- ✅ `git pull` will get the migration file
- ✅ `npx prisma migrate deploy` will find and apply it
- ✅ Database will be updated with new fields

---

## 📊 Summary

| Item | Status |
|------|--------|
| Migration created | ✅ Yes |
| Migration committed | ✅ Yes |
| Migration pushed to git | ✅ Yes |
| Ready for production | ✅ Yes |
| Will work now | ✅ Yes |

---

## 🎯 Next Steps

1. SSH to production server
2. Run: `git pull origin main`
3. Run: `npx prisma migrate deploy`
4. Run: `npm run build`
5. Run: `pm2 restart tixly-be`
6. Verify with endpoint test

---

**Status**: ✅ Ready for Production
**Migration File**: `20251021150517_add_lifetime_progress_and_room_type`
**Commit**: `e7f65eb`
**Action**: Run `npx prisma migrate deploy` on production

