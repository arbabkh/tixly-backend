# 🚨 PRODUCTION ACTION - DO THIS NOW

## ❌ Current Error

```
migrate found failed migrations in the target database
The `20251021150517_add_lifetime_progress_and_room_type` migration started at 2025-10-21 15:07:55.130999 UTC failed
```

---

## 🔍 Step 1: Check If Tables Exist (2 Minutes)

```bash
# SSH into server
ssh root@srv777326

# Connect to database
psql -U your_username -d tixly

# Run this query:
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'UserMissionProgress'
);

# Exit
\q
```

**Output:**
- `t` = Table EXISTS → Use **Option A** below
- `f` = Table DOESN'T EXIST → Use **Option B** below

---

## ✅ Option A: If Table EXISTS

### **Run This Command:**

```bash
cd /home/tixly/tixly-backend && \
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type && \
npx prisma migrate deploy && \
npx prisma generate && \
npm run build && \
pm2 restart tixly-be
```

---

## ✅ Option B: If Table DOESN'T EXIST

### **Run This Command:**

```bash
cd /home/tixly/tixly-backend && \
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type && \
npx prisma migrate deploy && \
npx prisma generate && \
npm run build && \
pm2 restart tixly-be
```

---

## 📋 Step-by-Step (If You Prefer)

### **Step 1: Navigate to App**
```bash
cd /home/tixly/tixly-backend
```

### **Step 2: Check Migration Status**
```bash
npx prisma migrate status
```

### **Step 3: Resolve Failed Migration**

**If tables exist:**
```bash
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type
```

**If tables don't exist:**
```bash
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type
```

### **Step 4: Deploy New Migrations**
```bash
npx prisma migrate deploy
```

### **Step 5: Regenerate Client**
```bash
npx prisma generate
```

### **Step 6: Build**
```bash
npm run build
```

### **Step 7: Restart Service**
```bash
pm2 restart tixly-be
```

---

## ✅ Expected Output

### **After `npx prisma migrate resolve`:**
```
Migration 20251021150517_add_lifetime_progress_and_room_type marked as applied.
```

### **After `npx prisma migrate deploy`:**
```
Applying migration `add_spin_result_and_quota`

✅ Successfully applied 1 migration
```

### **After `npx prisma generate`:**
```
✔ Generated Prisma Client (v5.x.x) to ./node_modules/@prisma/client in XXXms
```

### **After `npm run build`:**
```
> tixly-backend@1.0.0 build
> tsc

(no errors)
```

---

## 🔍 Verify It Worked

```bash
# Check migration status
npx prisma migrate status

# Should show:
# All migrations have been applied.

# Check tables exist
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota', 'UserMissionProgress', 'Mission');"

# Check service running
pm2 status

# Check logs
pm2 logs tixly-be
```

---

## 🎯 Summary

1. **Check if UserMissionProgress table exists** (2 min)
2. **Run Option A or B** (1 min)
3. **Verify it worked** (1 min)
4. **Done!** ✅

**Total time: ~5 minutes**

---

## 📁 Reference Files

- **PRODUCTION_MIGRATION_RECOVERY.md** - Detailed guide
- **MIGRATION_DECISION_TREE.md** - Decision tree
- **JACKPOT_PRODUCTION_DEPLOYMENT.md** - Full deployment guide

---

## 🚨 If Something Goes Wrong

### **Error: "Cannot find migration"**
```bash
# Check migration folder
ls -la prisma/migrations/
```

### **Error: "Still failing"**
```bash
# Check database logs
psql -U your_username -d tixly -c "SELECT * FROM _prisma_migrations;"
```

### **Error: "Permission denied"**
```bash
# Grant permissions
psql -U postgres -d tixly -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_username;"
```

---

## 💡 What's Happening

1. **Failed migration** is blocking new migrations
2. **Resolve it** by marking it as applied or rolled-back
3. **Deploy new migrations** for Jackpot Machine
4. **Regenerate client** so TypeScript knows about new models
5. **Build & restart** to deploy changes

---

**Do this now and Jackpot Machine will be live!** 🚀🎰

