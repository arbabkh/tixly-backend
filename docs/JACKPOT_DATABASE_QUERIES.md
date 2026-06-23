# 🎰 Jackpot Machine - Database Queries (SQL)

## 📋 Production Database Changes

Use these SQL queries to apply the Jackpot Machine changes directly to your production database.

---

## 1️⃣ Create SpinResult Table

```sql
CREATE TABLE "SpinResult" (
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

## 2️⃣ Create SpinQuota Table

```sql
CREATE TABLE "SpinQuota" (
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

## 3️⃣ Create Indexes

```sql
-- Index for SpinResult
CREATE INDEX "SpinResult_userId_createdAt_idx" ON "SpinResult"("userId", "createdAt");

-- Indexes for SpinQuota
CREATE INDEX "SpinQuota_userId_date_idx" ON "SpinQuota"("userId", "date");
```

---

## 4️⃣ Add Relations to User Table

```sql
-- These are already handled by the foreign keys above
-- But if you need to verify the User table has the relations:

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "spinResults" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "spinQuotas" TEXT;

-- Note: These columns are not actually needed in PostgreSQL
-- The relations are defined through the foreign keys in SpinResult and SpinQuota tables
```

---

## 🔍 Verify Tables Created

```sql
-- Check if SpinResult table exists
SELECT * FROM information_schema.tables 
WHERE table_name = 'SpinResult';

-- Check if SpinQuota table exists
SELECT * FROM information_schema.tables 
WHERE table_name = 'SpinQuota';

-- Check SpinResult structure
\d "SpinResult"

-- Check SpinQuota structure
\d "SpinQuota"
```

---

## 📊 Sample Data Queries

### **Insert Sample User Spin**

```sql
-- First, create a quota for today
INSERT INTO "SpinQuota" (id, "userId", date, "freeSpinUsed", "extraSpins", "updatedAt")
VALUES (
  'quota-' || gen_random_uuid()::text,
  'user-id-here',
  CURRENT_DATE,
  false,
  0,
  CURRENT_TIMESTAMP
);

-- Then, insert a spin result
INSERT INTO "SpinResult" (id, "userId", "quotaId", column1, column2, column3, "rewardType", "rewardAmount", "isJackpot")
VALUES (
  'spin-' || gen_random_uuid()::text,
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

## 🔄 Query Examples

### **Get User's Spin Status for Today**

```sql
SELECT 
  "freeSpinUsed",
  "extraSpins",
  (SELECT COUNT(*) FROM "SpinResult" 
   WHERE "userId" = 'user-id-here' 
   AND DATE("createdAt") = CURRENT_DATE) as spins_used_today
FROM "SpinQuota"
WHERE "userId" = 'user-id-here'
AND date = CURRENT_DATE;
```

---

### **Get User's Spin History**

```sql
SELECT 
  id,
  "userId",
  column1,
  column2,
  column3,
  "rewardType",
  "rewardAmount",
  "isJackpot",
  "createdAt"
FROM "SpinResult"
WHERE "userId" = 'user-id-here'
ORDER BY "createdAt" DESC
LIMIT 20;
```

---

### **Get Spin Statistics**

```sql
SELECT 
  COUNT(*) as total_spins,
  SUM(CASE WHEN "rewardType" = 'TICKET' THEN "rewardAmount" ELSE 0 END) as total_tickets_won,
  SUM(CASE WHEN "rewardType" = 'EXTRA_SPIN' THEN "rewardAmount" ELSE 0 END) as total_extra_spins_won,
  COUNT(CASE WHEN "isJackpot" = true THEN 1 END) as jackpot_count
FROM "SpinResult"
WHERE "userId" = 'user-id-here';
```

---

### **Get Today's Quota**

```sql
SELECT *
FROM "SpinQuota"
WHERE "userId" = 'user-id-here'
AND date = CURRENT_DATE;
```

---

### **Get All Jackpots (MEGA & Regular)**

```sql
SELECT 
  id,
  "userId",
  column1,
  column2,
  column3,
  "rewardAmount",
  "createdAt"
FROM "SpinResult"
WHERE "isJackpot" = true
ORDER BY "createdAt" DESC
LIMIT 50;
```

---

### **Get MEGA Jackpots (3 Gems)**

```sql
SELECT 
  id,
  "userId",
  column1,
  column2,
  column3,
  "rewardAmount",
  "createdAt"
FROM "SpinResult"
WHERE column1 = 'gem' 
AND column2 = 'gem' 
AND column3 = 'gem'
ORDER BY "createdAt" DESC;
```

---

### **Get Regular Jackpots (3 Tickets)**

```sql
SELECT 
  id,
  "userId",
  column1,
  column2,
  column3,
  "rewardAmount",
  "createdAt"
FROM "SpinResult"
WHERE column1 = 'ticket' 
AND column2 = 'ticket' 
AND column3 = 'ticket'
ORDER BY "createdAt" DESC;
```

---

## 🧹 Cleanup Queries (If Needed)

### **Delete All Spins for a User**

```sql
DELETE FROM "SpinResult"
WHERE "userId" = 'user-id-here';
```

---

### **Delete All Quotas for a User**

```sql
DELETE FROM "SpinQuota"
WHERE "userId" = 'user-id-here';
```

---

### **Reset Today's Quota**

```sql
DELETE FROM "SpinQuota"
WHERE "userId" = 'user-id-here'
AND date = CURRENT_DATE;
```

---

## ✅ Verification Checklist

After running the queries:

- [ ] SpinResult table created
- [ ] SpinQuota table created
- [ ] Indexes created
- [ ] Foreign keys working
- [ ] Can insert sample data
- [ ] Can query data
- [ ] Relations verified

---

## 🚀 Deployment Steps

1. **Backup Database**
   ```bash
   pg_dump -U username -d database_name > backup.sql
   ```

2. **Run Queries**
   ```bash
   psql -U username -d database_name -f queries.sql
   ```

3. **Verify**
   ```bash
   psql -U username -d database_name
   \d "SpinResult"
   \d "SpinQuota"
   ```

4. **Test API**
   ```bash
   curl -X GET http://localhost:3001/api/games/spin-status \
     -H "Authorization: Bearer <token>"
   ```

---

**Ready to deploy!** 🎰

