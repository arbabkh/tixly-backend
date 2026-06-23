# 🚨 Production Migration Recovery

## ❌ Error

```
migrate found failed migrations in the target database
The `20251021150517_add_lifetime_progress_and_room_type` migration started at 2025-10-21 15:07:55.130999 UTC failed
```

## 🔍 Root Cause

A previous migration failed and is stuck in the database. Prisma won't apply new migrations until this is resolved.

---

## ✅ Solution (3 Options)

### **Option 1: Resolve the Failed Migration (Recommended)**

```bash
# Check migration status
npx prisma migrate status

# Resolve the failed migration
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type

# Then apply pending migrations
npx prisma migrate deploy
```

---

### **Option 2: Mark Migration as Rolled Back**

```bash
# Mark the failed migration as rolled back
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type

# Verify status
npx prisma migrate status

# Deploy new migrations
npx prisma migrate deploy
```

---

### **Option 3: Mark Migration as Applied (If It Actually Succeeded)**

```bash
# If the migration actually succeeded in the database, mark it as applied
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type

# Then deploy new migrations
npx prisma migrate deploy
```

---

## 🔧 Step-by-Step Fix

### **Step 1: Check Migration Status**

```bash
cd /home/tixly/tixly-backend

# See which migrations failed
npx prisma migrate status
```

**Expected Output:**
```
Following migration have not yet been applied:
  20251021150517_add_lifetime_progress_and_room_type (failed)
  20251021160000_add_spin_result_and_quota (pending)
```

---

### **Step 2: Check Database for the Failed Migration**

```bash
# Connect to database
psql -U your_username -d tixly

# Check if the tables from the failed migration exist
\d "UserMissionProgress"
\d "Mission"

# If tables exist, the migration succeeded in DB but Prisma doesn't know
# If tables don't exist, the migration truly failed
```

---

### **Step 3: Resolve Based on What You Found**

#### **If Tables Exist (Migration succeeded in DB):**
```bash
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type
```

#### **If Tables Don't Exist (Migration truly failed):**
```bash
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type
```

---

### **Step 4: Verify Resolution**

```bash
# Check status again
npx prisma migrate status

# Should show:
# All migrations have been applied.
```

---

### **Step 5: Apply New Migrations**

```bash
# Now apply the new Jackpot Machine migration
npx prisma migrate deploy

# Regenerate client
npx prisma generate

# Build
npm run build

# Restart
pm2 restart tixly-be
```

---

## 🎯 Quick Fix (Copy & Paste)

### **If Tables Exist:**
```bash
cd /home/tixly/tixly-backend && \
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type && \
npx prisma migrate deploy && \
npx prisma generate && \
npm run build && \
pm2 restart tixly-be
```

### **If Tables Don't Exist:**
```bash
cd /home/tixly/tixly-backend && \
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type && \
npx prisma migrate deploy && \
npx prisma generate && \
npm run build && \
pm2 restart tixly-be
```

---

## 🔍 How to Check If Tables Exist

```bash
# Connect to database
psql -U your_username -d tixly

# Check for UserMissionProgress table
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'UserMissionProgress'
);

# Check for Mission table
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'Mission'
);

# Exit
\q
```

**Output:**
- `t` (true) = Table exists
- `f` (false) = Table doesn't exist

---

## 📋 Migration History

```bash
# See all migrations and their status
npx prisma migrate status

# See migration details
cat prisma/migrations/20251021150517_add_lifetime_progress_and_room_type/migration.sql
```

---

## 🚨 If Still Having Issues

### **Nuclear Option: Reset Migrations (⚠️ DANGEROUS)**

```bash
# ⚠️ ONLY if you're sure about this
# This will reset all migrations - use with caution!

# Backup database first!
pg_dump -U your_username -d tixly > backup_before_reset.sql

# Reset migrations
npx prisma migrate reset --force

# This will:
# 1. Drop all tables
# 2. Re-apply all migrations
# 3. Regenerate Prisma client
```

---

## 📞 Support

### **Check Prisma Docs**
https://pris.ly/d/migrate-resolve

### **Common Issues**

**Issue**: "Cannot find migration"
**Solution**: Check migration folder: `ls -la prisma/migrations/`

**Issue**: "Permission denied"
**Solution**: Ensure database user has permissions

**Issue**: "Still failing after resolve"
**Solution**: Check database logs: `psql -U your_username -d tixly -c "SELECT * FROM _prisma_migrations;"`

---

## ✅ Verification

After fixing:

```bash
# Check migrations applied
npx prisma migrate status

# Check tables exist
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota', 'UserMissionProgress', 'Mission');"

# Build should work
npm run build

# Service should be running
pm2 status
```

---

**Follow the steps above and the migration will be fixed!** 🚀

