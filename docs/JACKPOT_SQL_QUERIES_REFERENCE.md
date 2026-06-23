# 🎰 Jackpot Machine - SQL Queries Reference

## 📋 Complete SQL Query Reference

All SQL queries organized by use case for easy copy-paste.

---

## 🔧 Setup Queries

### **Create SpinResult Table**

```sql
CREATE TABLE IF NOT EXISTS "SpinResult" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "quotaId" TEXT,
  "column1" TEXT NOT NULL,
  "column2" TEXT NOT NULL,
  "column3" TEXT NOT NULL,
  "rewardType" TEXT NOT NULL,
  "rewardAmount" INTEGER NOT NULL,
  "isJackpot" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SpinResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SpinResult_quotaId_fkey" FOREIGN KEY ("quotaId") REFERENCES "SpinQuota" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
```

---

### **Create SpinQuota Table**

```sql
CREATE TABLE IF NOT EXISTS "SpinQuota" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "freeSpinUsed" BOOLEAN NOT NULL DEFAULT false,
  "extraSpins" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SpinQuota_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SpinQuota_userId_date_key" UNIQUE("userId", "date")
);
```

---

### **Create Indexes**

```sql
CREATE INDEX IF NOT EXISTS "SpinResult_userId_createdAt_idx" ON "SpinResult"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "SpinQuota_userId_date_idx" ON "SpinQuota"("userId", "date");
```

---

## 📊 Read Queries

### **Get User's Spin Status Today**

```sql
SELECT 
  sq."freeSpinUsed",
  sq."extraSpins",
  (1 - CASE WHEN sq."freeSpinUsed" THEN 1 ELSE 0 END + sq."extraSpins") as spins_remaining,
  (SELECT COUNT(*) FROM "SpinResult" 
   WHERE "userId" = 'USER_ID' 
   AND DATE("createdAt") = CURRENT_DATE) as spins_used_today
FROM "SpinQuota" sq
WHERE sq."userId" = 'USER_ID'
AND sq.date = CURRENT_DATE;
```

---

### **Get User's Spin History (Last 20)**

```sql
SELECT 
  id,
  column1,
  column2,
  column3,
  "rewardType",
  "rewardAmount",
  "isJackpot",
  "createdAt"
FROM "SpinResult"
WHERE "userId" = 'USER_ID'
ORDER BY "createdAt" DESC
LIMIT 20;
```

---

### **Get User's Spin Statistics**

```sql
SELECT 
  COUNT(*) as total_spins,
  SUM(CASE WHEN "rewardType" = 'TICKET' THEN "rewardAmount" ELSE 0 END) as total_tickets_won,
  SUM(CASE WHEN "rewardType" = 'EXTRA_SPIN' THEN "rewardAmount" ELSE 0 END) as total_extra_spins_won,
  COUNT(CASE WHEN "isJackpot" = true THEN 1 END) as jackpot_count,
  COUNT(CASE WHEN column1 = 'gem' AND column2 = 'gem' AND column3 = 'gem' THEN 1 END) as mega_jackpot_count
FROM "SpinResult"
WHERE "userId" = 'USER_ID';
```

---

### **Get All MEGA Jackpots (3 Gems)**

```sql
SELECT 
  sr.id,
  sr."userId",
  sr."rewardAmount",
  sr."createdAt",
  u.username
FROM "SpinResult" sr
JOIN "User" u ON sr."userId" = u.id
WHERE sr.column1 = 'gem' 
AND sr.column2 = 'gem' 
AND sr.column3 = 'gem'
ORDER BY sr."createdAt" DESC
LIMIT 50;
```

---

### **Get All Regular Jackpots (3 Tickets)**

```sql
SELECT 
  sr.id,
  sr."userId",
  sr."rewardAmount",
  sr."createdAt",
  u.username
FROM "SpinResult" sr
JOIN "User" u ON sr."userId" = u.id
WHERE sr.column1 = 'ticket' 
AND sr.column2 = 'ticket' 
AND sr.column3 = 'ticket'
ORDER BY sr."createdAt" DESC
LIMIT 50;
```

---

### **Get All Jackpots (MEGA + Regular)**

```sql
SELECT 
  sr.id,
  sr."userId",
  sr.column1,
  sr.column2,
  sr.column3,
  sr."rewardAmount",
  sr."createdAt",
  u.username,
  CASE 
    WHEN sr.column1 = 'gem' AND sr.column2 = 'gem' AND sr.column3 = 'gem' THEN 'MEGA JACKPOT'
    WHEN sr.column1 = 'ticket' AND sr.column2 = 'ticket' AND sr.column3 = 'ticket' THEN 'JACKPOT'
    ELSE 'OTHER'
  END as jackpot_type
FROM "SpinResult" sr
JOIN "User" u ON sr."userId" = u.id
WHERE sr."isJackpot" = true
ORDER BY sr."createdAt" DESC
LIMIT 100;
```

---

### **Get Today's Quota for User**

```sql
SELECT *
FROM "SpinQuota"
WHERE "userId" = 'USER_ID'
AND date = CURRENT_DATE;
```

---

### **Get Spins by Reward Type**

```sql
SELECT 
  "rewardType",
  COUNT(*) as count,
  SUM("rewardAmount") as total_amount
FROM "SpinResult"
WHERE "userId" = 'USER_ID'
GROUP BY "rewardType";
```

---

## ✏️ Write Queries

### **Create Quota for User Today**

```sql
INSERT INTO "SpinQuota" (id, "userId", date, "freeSpinUsed", "extraSpins", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'USER_ID',
  CURRENT_DATE,
  false,
  0,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("userId", date) DO NOTHING;
```

---

### **Record Spin Result**

```sql
INSERT INTO "SpinResult" (id, "userId", "quotaId", column1, column2, column3, "rewardType", "rewardAmount", "isJackpot")
VALUES (
  gen_random_uuid()::text,
  'USER_ID',
  'QUOTA_ID',
  'gem',
  'gem',
  'gem',
  'TICKET',
  100,
  true
);
```

---

### **Update Extra Spins**

```sql
UPDATE "SpinQuota"
SET "extraSpins" = "extraSpins" + 1,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "userId" = 'USER_ID'
AND date = CURRENT_DATE;
```

---

### **Mark Free Spin as Used**

```sql
UPDATE "SpinQuota"
SET "freeSpinUsed" = true,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "userId" = 'USER_ID'
AND date = CURRENT_DATE;
```

---

## 🗑️ Delete Queries

### **Delete User's Spins**

```sql
DELETE FROM "SpinResult"
WHERE "userId" = 'USER_ID';
```

---

### **Delete User's Quotas**

```sql
DELETE FROM "SpinQuota"
WHERE "userId" = 'USER_ID';
```

---

### **Reset Today's Quota**

```sql
DELETE FROM "SpinQuota"
WHERE "userId" = 'USER_ID'
AND date = CURRENT_DATE;
```

---

### **Delete Old Spins (Older than 30 days)**

```sql
DELETE FROM "SpinResult"
WHERE "createdAt" < CURRENT_TIMESTAMP - INTERVAL '30 days';
```

---

## 🔍 Verification Queries

### **Check Table Sizes**

```sql
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE tablename IN ('SpinResult', 'SpinQuota')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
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
SELECT indexname, tablename, indexdef
FROM pg_indexes
WHERE tablename IN ('SpinResult', 'SpinQuota')
ORDER BY tablename, indexname;
```

---

**All queries ready to use!** 🚀

