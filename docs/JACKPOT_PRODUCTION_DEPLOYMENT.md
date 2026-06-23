# 🎰 Jackpot Machine - Production Deployment Guide

## 📋 Quick Deployment Steps

### **Step 1: Backup Database**

```bash
# Create backup
pg_dump -U your_username -h localhost -d tixly > backup_$(date +%Y%m%d_%H%M%S).sql

# Verify backup
ls -lh backup_*.sql
```

---

### **Step 2: Apply Database Migration (SQL Queries)**

#### **Option A: Using SQL File (Recommended)**

```bash
# Run the migration script
psql -U your_username -h localhost -d tixly -f jackpot_migration.sql

# Expected output:
# CREATE TABLE
# CREATE INDEX
# ✅ Jackpot Machine database migration completed successfully!
```

#### **Option B: Using Prisma (If Using Prisma)**

```bash
# Deploy migrations
npx prisma migrate deploy

# Or create new migration
npx prisma migrate dev --name add_spin_result_and_quota
```

---

### **Step 3: Verify Database Changes**

```bash
# Connect to database
psql -U your_username -h localhost -d tixly

# Check tables
\dt "SpinResult"
\dt "SpinQuota"

# Show structures
\d "SpinResult"
\d "SpinQuota"

# Exit
\q
```

---

### **Step 4: Deploy Backend Code**

```bash
# Build
npm run build

# Restart service
pm2 restart tixly-be
# or
systemctl restart tixly-backend
# or
docker restart tixly-backend
```

---

### **Step 5: Test API Endpoints**

```bash
# Get spin status
curl -X GET http://your-domain.com/api/games/spin-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Test MEGA JACKPOT
curl -X POST http://your-domain.com/api/games/spin-result \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "column1": "gem",
    "column2": "gem",
    "column3": "gem"
  }'

# Get spin history
curl -X GET http://your-domain.com/api/games/spin-history \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 🔍 Verification Queries

### **Check Tables Exist**

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_name IN ('SpinResult', 'SpinQuota');
```

---

### **Check Row Counts**

```sql
SELECT 'SpinResult' as table_name, COUNT(*) as rows FROM "SpinResult"
UNION ALL
SELECT 'SpinQuota' as table_name, COUNT(*) as rows FROM "SpinQuota";
```

---

### **Check Indexes**

```sql
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('SpinResult', 'SpinQuota');
```

---

### **Check Foreign Keys**

```sql
SELECT constraint_name, table_name, column_name 
FROM information_schema.key_column_usage 
WHERE table_name IN ('SpinResult', 'SpinQuota') 
AND foreign_table_name IS NOT NULL;
```

---

## 📊 Sample Data Queries

### **Create Test Quota**

```sql
INSERT INTO "SpinQuota" (id, "userId", date, "freeSpinUsed", "extraSpins", "updatedAt")
VALUES (
  'quota-test-' || gen_random_uuid()::text,
  'user-id-here',
  CURRENT_DATE,
  false,
  0,
  CURRENT_TIMESTAMP
);
```

---

### **Create Test Spin (MEGA JACKPOT)**

```sql
INSERT INTO "SpinResult" (id, "userId", "quotaId", column1, column2, column3, "rewardType", "rewardAmount", "isJackpot")
VALUES (
  'spin-test-' || gen_random_uuid()::text,
  'user-id-here',
  'quota-id-here',
  'gem',
  'gem',
  'gem',
  'TICKET',
  100,
  true
);
```

---

### **Get User's Spins Today**

```sql
SELECT 
  sr.id,
  sr.column1,
  sr.column2,
  sr.column3,
  sr."rewardType",
  sr."rewardAmount",
  sr."isJackpot",
  sr."createdAt"
FROM "SpinResult" sr
WHERE sr."userId" = 'user-id-here'
AND DATE(sr."createdAt") = CURRENT_DATE
ORDER BY sr."createdAt" DESC;
```

---

### **Get All MEGA Jackpots**

```sql
SELECT 
  sr.id,
  sr."userId",
  sr."rewardAmount",
  sr."createdAt"
FROM "SpinResult" sr
WHERE sr.column1 = 'gem' 
AND sr.column2 = 'gem' 
AND sr.column3 = 'gem'
ORDER BY sr."createdAt" DESC
LIMIT 50;
```

---

## 🚨 Rollback Plan

### **If Something Goes Wrong**

```bash
# Restore from backup
psql -U your_username -h localhost -d tixly < backup_YYYYMMDD_HHMMSS.sql

# Or drop tables
psql -U your_username -h localhost -d tixly -c "DROP TABLE IF EXISTS \"SpinResult\" CASCADE;"
psql -U your_username -h localhost -d tixly -c "DROP TABLE IF EXISTS \"SpinQuota\" CASCADE;"
```

---

## ✅ Deployment Checklist

- [ ] Database backup created
- [ ] SQL migration applied
- [ ] Tables verified
- [ ] Backend code deployed
- [ ] Services restarted
- [ ] API endpoints tested
- [ ] Sample spin tested
- [ ] Logs checked
- [ ] Performance monitored

---

## 📁 Files Needed

1. **jackpot_migration.sql** - Database migration script
2. **src/modules/games/controller.ts** - Updated controller
3. **src/modules/games/routes.ts** - Updated routes
4. **prisma/schema.prisma** - Updated schema (if using Prisma)

---

## 🎯 Database Schema

### **SpinResult Table**
```
id (TEXT) - Primary Key
userId (TEXT) - Foreign Key to User
quotaId (TEXT) - Foreign Key to SpinQuota
column1, column2, column3 (TEXT) - Symbols
rewardType (TEXT) - TICKET or EXTRA_SPIN
rewardAmount (INTEGER) - Amount of reward
isJackpot (BOOLEAN) - Is this a jackpot?
createdAt (TIMESTAMP) - When spin occurred
```

### **SpinQuota Table**
```
id (TEXT) - Primary Key
userId (TEXT) - Foreign Key to User
date (DATE) - Today's date
freeSpinUsed (BOOLEAN) - Was free spin used?
extraSpins (INTEGER) - Extra spins available
createdAt (TIMESTAMP) - When quota created
updatedAt (TIMESTAMP) - When quota updated
```

---

**Ready for production!** 🚀

