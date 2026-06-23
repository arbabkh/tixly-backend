# 🚀 Production Fix Instructions

## 🔍 The Problem

Your production server is running **OLD CODE** that doesn't have the `skipDuplicates: true` fix.

**Evidence**:
- Local code: ✅ Shows 7 continuous missions + progress = 4
- Production: ❌ Shows 0 continuous missions + progress = 0

## ✅ The Solution

You need to **rebuild and restart** the production server.

### Step 1: SSH to Production Server

```bash
ssh root@srv777326
```

### Step 2: Go to App Directory

```bash
cd /home/tixly/tixly-backend
```

### Step 3: Pull Latest Code

```bash
git pull origin main
```

**Verify you see the latest commit**:
```bash
git log --oneline -5
```

Should show: `bf01cdb Fix mission initialization: add skipDuplicates to createMany calls`

### Step 4: Rebuild

```bash
npm run build
```

### Step 5: Restart Server

```bash
pm2 restart tixly-be
```

### Step 6: Verify

```bash
# Check logs
tail -f logs/app.log

# Or check if server is running
pm2 status
```

### Step 7: Test

1. **Watch an ad** from your app
2. **Fetch missions**: `GET /api/missions`
3. **Check response** - should now show:
   - ✅ 7 continuous missions in `continuous.adWatching`
   - ✅ Progress incrementing correctly

## 📋 Complete Commands (Copy & Paste)

```bash
ssh root@srv777326
cd /home/tixly/tixly-backend
git pull origin main
npm run build
pm2 restart tixly-be
sleep 2
pm2 status
```

## ✅ Expected Result After Fix

```json
{
  "continuous": {
    "adWatching": [
      {
        "title": "Ad Explorer I",
        "target": 3,
        "progress": 1,           // ✅ Shows correct progress!
        "lifetimeProgress": 1,   // ✅ Increments correctly!
        "isInProgress": true
      }
      // ... 6 more missions
    ]
  },
  "daily": [
    {
      "title": "Daily Ad Watcher - Tue Oct 21 2025",
      "target": 10,
      "progress": 4,           // ✅ Shows correct daily progress!
      "isInProgress": true
    }
    // ... 2 more daily missions
  ]
}
```

## 🔧 Troubleshooting

### If build fails:
```bash
npm install
npm run build
```

### If restart fails:
```bash
pm2 kill
npm run dev &
```

### If you need to check the code:
```bash
grep -n "skipDuplicates" src/services/missionsService.ts
```

Should show 2 lines with `skipDuplicates: true`

---

**Status**: Ready to deploy ✅

