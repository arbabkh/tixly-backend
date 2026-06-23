# 🎯 Migration Decision Tree

## ❓ Do You Know If The Failed Migration Actually Succeeded?

---

## 🔍 Step 1: Check Database Tables

```bash
# SSH into production
ssh root@srv777326

# Connect to database
psql -U your_username -d tixly

# Run this query:
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'UserMissionProgress'
);
```

---

## 📊 Decision Tree

```
┌─────────────────────────────────────────────────────────┐
│ Does UserMissionProgress table exist in database?       │
└─────────────────────────────────────────────────────────┘
                          │
                ┌─────────┴─────────┐
                │                   │
              YES                  NO
                │                   │
                ▼                   ▼
        ┌──────────────┐    ┌──────────────┐
        │ Migration    │    │ Migration    │
        │ SUCCEEDED    │    │ FAILED       │
        │ in DB        │    │ in DB        │
        └──────────────┘    └──────────────┘
                │                   │
                ▼                   ▼
        ┌──────────────┐    ┌──────────────┐
        │ Mark as      │    │ Mark as      │
        │ APPLIED      │    │ ROLLED-BACK  │
        └──────────────┘    └──────────────┘
                │                   │
                ▼                   ▼
        npx prisma migrate  npx prisma migrate
        resolve --applied   resolve --rolled-back
        20251021150517...   20251021150517...
```

---

## ✅ Option A: Tables Exist (Migration Succeeded)

### **Run This:**

```bash
cd /home/tixly/tixly-backend

# Mark migration as applied
npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type

# Verify
npx prisma migrate status

# Deploy new migrations
npx prisma migrate deploy

# Regenerate client
npx prisma generate

# Build
npm run build

# Restart
pm2 restart tixly-be
```

---

## ❌ Option B: Tables Don't Exist (Migration Failed)

### **Run This:**

```bash
cd /home/tixly/tixly-backend

# Mark migration as rolled back
npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type

# Verify
npx prisma migrate status

# Deploy all migrations (including the failed one again)
npx prisma migrate deploy

# Regenerate client
npx prisma generate

# Build
npm run build

# Restart
pm2 restart tixly-be
```

---

## 🚀 Complete One-Liner Solutions

### **If Tables Exist:**
```bash
cd /home/tixly/tixly-backend && npx prisma migrate resolve --applied 20251021150517_add_lifetime_progress_and_room_type && npx prisma migrate deploy && npx prisma generate && npm run build && pm2 restart tixly-be
```

### **If Tables Don't Exist:**
```bash
cd /home/tixly/tixly-backend && npx prisma migrate resolve --rolled-back 20251021150517_add_lifetime_progress_and_room_type && npx prisma migrate deploy && npx prisma generate && npm run build && pm2 restart tixly-be
```

---

## 🔍 How to Check (Detailed)

### **Method 1: Using psql**

```bash
# Connect to database
psql -U your_username -d tixly

# Check if table exists
\dt "UserMissionProgress"

# If you see the table listed, it EXISTS
# If you see "Did not find any relation", it DOESN'T EXIST

# Exit
\q
```

---

### **Method 2: Using SQL Query**

```bash
# Connect and run query
psql -U your_username -d tixly -c "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'UserMissionProgress');"

# Output:
# t = TRUE (table exists)
# f = FALSE (table doesn't exist)
```

---

### **Method 3: Check All Tables**

```bash
# List all tables
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"

# Look for:
# - UserMissionProgress
# - Mission
# - SpinResult
# - SpinQuota
```

---

## 📋 What Each Command Does

| Command | Purpose |
|---------|---------|
| `npx prisma migrate status` | Shows which migrations failed/pending |
| `npx prisma migrate resolve --applied` | Marks migration as successfully applied |
| `npx prisma migrate resolve --rolled-back` | Marks migration as rolled back |
| `npx prisma migrate deploy` | Applies all pending migrations |
| `npx prisma generate` | Regenerates Prisma client |
| `npm run build` | Compiles TypeScript |
| `pm2 restart tixly-be` | Restarts the service |

---

## ✅ Verification After Fix

```bash
# Check migration status
npx prisma migrate status

# Should output:
# All migrations have been applied.

# Check tables exist
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota', 'UserMissionProgress', 'Mission');"

# Build should work
npm run build

# Service should be running
pm2 status
```

---

## 🎯 Summary

1. **Check if UserMissionProgress table exists**
2. **If YES**: Use `--applied` option
3. **If NO**: Use `--rolled-back` option
4. **Then**: Deploy, generate, build, restart

---

**Choose your option and run the command!** 🚀

