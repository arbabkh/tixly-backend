# 🚨 IMMEDIATE ACTION REQUIRED

## ❌ Current Error

```
Property 'spinQuota' does not exist on type 'PrismaClient'
Property 'spinResult' does not exist on type 'PrismaClient'
```

## ✅ Solution (Run These Commands)

### **On Production Server:**

```bash
# SSH into server
ssh root@srv777326

# Navigate to app
cd /home/tixly/tixly-backend

# Pull latest code
git pull origin main

# Install dependencies
npm install

# ⚠️ CRITICAL: Apply Prisma migration (creates database tables)
npx prisma migrate deploy

# ⚠️ CRITICAL: Regenerate Prisma client (updates TypeScript types)
npx prisma generate

# Now build should work
npm run build

# Restart service
pm2 restart tixly-be
```

---

## 🎯 What Each Command Does

| Command | Purpose |
|---------|---------|
| `git pull origin main` | Get latest code with schema changes |
| `npm install` | Install any new dependencies |
| `npx prisma migrate deploy` | **Creates SpinResult & SpinQuota tables** |
| `npx prisma generate` | **Regenerates Prisma client with new models** |
| `npm run build` | Compiles TypeScript (now with spinQuota & spinResult) |
| `pm2 restart tixly-be` | Restarts the service |

---

## ⚡ Quick Copy-Paste (One Command)

```bash
cd /home/tixly/tixly-backend && git pull origin main && npm install && npx prisma migrate deploy && npx prisma generate && npm run build && pm2 restart tixly-be
```

---

## 🔍 Verify It Worked

After running the commands above, verify:

```bash
# Check if build succeeded
npm run build

# Check if tables exist
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota');"

# Check if service is running
pm2 status

# Check logs
pm2 logs tixly-be
```

---

## 📊 What's Happening

1. **Prisma Schema** has the new models (SpinResult, SpinQuota)
2. **Migration files** exist but haven't been applied to production database
3. **Prisma client** hasn't been regenerated with the new models
4. **TypeScript** can't find the models because Prisma client is outdated

**Solution**: Run migration → Regenerate client → Build

---

## ✅ Expected Output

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

(no errors - build successful!)
```

---

## 🚨 If You Get Errors

### **Error: "No migration found"**
```bash
# Create migration from schema
npx prisma migrate dev --name add_spin_result_and_quota
```

### **Error: "Foreign key constraint failed"**
```bash
# Ensure User table exists
psql -U your_username -d tixly -c "SELECT COUNT(*) FROM \"User\";"
```

### **Error: "Permission denied"**
```bash
# Ensure database user has permissions
psql -U postgres -d tixly -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_username;"
```

---

## 📝 Summary

**The issue**: Prisma schema has new models, but production database doesn't have the tables yet.

**The fix**: 
1. Apply migration (creates tables)
2. Regenerate Prisma client (updates TypeScript types)
3. Build (now TypeScript can find the models)

**Time to fix**: ~2 minutes

---

## 🎯 Next Steps

1. ✅ Run the commands above
2. ✅ Verify build succeeds
3. ✅ Check service is running
4. ✅ Test API endpoints

---

**Ready to fix!** 🚀

