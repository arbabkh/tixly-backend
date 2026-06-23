# 🚨 Production Build Error - Fix Guide

## ❌ Error

```
Property 'spinQuota' does not exist on type 'PrismaClient'
Property 'spinResult' does not exist on type 'PrismaClient'
```

## 🔍 Root Cause

The Prisma schema changes haven't been applied to the production database yet. The TypeScript compiler is trying to use models that don't exist in the Prisma client.

---

## ✅ Solution (2 Steps)

### **Step 1: Apply Prisma Migration**

```bash
# SSH into production server
ssh root@srv777326

# Navigate to app directory
cd /home/tixly/tixly-backend

# Deploy the migration
npx prisma migrate deploy
```

**Expected Output:**
```
Applying migration `add_spin_result_and_quota`

✅ Successfully applied 1 migration
```

---

### **Step 2: Generate Prisma Client**

```bash
# Generate Prisma client
npx prisma generate

# Expected output:
# ✔ Generated Prisma Client (v5.x.x) to ./node_modules/@prisma/client in XXXms
```

---

### **Step 3: Build Again**

```bash
# Now build should work
npm run build

# Expected output:
# > tixly-backend@1.0.0 build
# > tsc
# (no errors)
```

---

## 🔧 Alternative: If Migration File Doesn't Exist

If you get an error like "No migration found", you need to create the migration first:

```bash
# Create migration from schema changes
npx prisma migrate dev --name add_spin_result_and_quota

# This will:
# 1. Create the migration file
# 2. Apply it to the database
# 3. Generate Prisma client
```

---

## 📋 Complete Production Deployment Steps

```bash
# 1. SSH into server
ssh root@srv777326

# 2. Navigate to app
cd /home/tixly/tixly-backend

# 3. Pull latest code
git pull origin main

# 4. Install dependencies
npm install

# 5. Apply Prisma migration (CRITICAL - this creates the tables)
npx prisma migrate deploy

# 6. Generate Prisma client (CRITICAL - this regenerates the client)
npx prisma generate

# 7. Build (should work now)
npm run build

# 8. Restart service
pm2 restart tixly-be
# or
systemctl restart tixly-backend
```

---

## ⚡ Quick One-Liner (Copy & Paste)

```bash
cd /home/tixly/tixly-backend && git pull origin main && npm install && npx prisma migrate deploy && npx prisma generate && npm run build && pm2 restart tixly-be
```

---

## ✅ Verification

After running the migration, verify:

```bash
# Check if tables exist
psql -U username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota');"

# Check Prisma client generated
ls -la node_modules/@prisma/client/

# Try build again
npm run build
```

---

## 🎯 Quick Fix (Copy-Paste)

```bash
cd /home/tixly/tixly-backend && \
npx prisma migrate deploy && \
npx prisma generate && \
npm run build && \
pm2 restart tixly-be
```

---

## 📊 What Happens

1. **Prisma Migrate Deploy** - Applies database migrations
2. **Prisma Generate** - Regenerates Prisma client with new models
3. **npm run build** - Compiles TypeScript (now with spinQuota and spinResult models)
4. **pm2 restart** - Restarts the service

---

## 🚨 If Still Getting Errors

### **Check Prisma Schema**

```bash
# Verify schema has the models
cat prisma/schema.prisma | grep -A 5 "model SpinResult"
cat prisma/schema.prisma | grep -A 5 "model SpinQuota"

# Should output:
# model SpinResult {
#   id          String   @id @default(uuid())
#   userId      String
#   quotaId     String?
#   column1     String
```

### **Check Migration Files**

```bash
# List migrations
ls -la prisma/migrations/

# Should see a folder with add_spin_result_and_quota
# Example: 20241021120000_add_spin_result_and_quota
```

### **Check Migration Status**

```bash
# See which migrations are pending
npx prisma migrate status

# Should show:
# Following migration have not yet been applied:
# 20241021120000_add_spin_result_and_quota
```

### **Force Regenerate**

```bash
# Delete and regenerate
rm -rf node_modules/@prisma/client
npx prisma generate

# Verify it worked
ls -la node_modules/@prisma/client/
```

### **Check Database Tables**

```bash
# Connect to database and check tables
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota');"

# Should output:
#  table_name
# ────────────
#  SpinResult
#  SpinQuota
```

---

## 📝 Notes

- ✅ Prisma migrations are safe - they check if tables exist
- ✅ `prisma migrate deploy` is for production (doesn't prompt)
- ✅ `prisma migrate dev` is for development (interactive)
- ✅ Always run `prisma generate` after migrations

---

**Run the migration and build should work!** 🚀

