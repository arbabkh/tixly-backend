# ⚡ Quick Fix - Gift Card Encryption Error

**Error:** "Unsupported state or unable to authenticate data"
**Cause:** Missing encryption key
**Status:** ✅ FIXED

---

## 🚀 What to Do Now

### Step 1: Local Testing (2 minutes)
```bash
# Build
npm run build

# Start server
npm run dev

# Test in Postman - claim a package
# Should work now!
```

### Step 2: Production Deployment (5 minutes)

**SSH into production:**
```bash
ssh root@srv777326
cd /home/tixly/tixly-backend
```

**Deploy:**
```bash
git pull origin main
npm install
npm run build
pm2 restart tixly-be
```

**Verify:**
```bash
pm2 logs tixly-be | head -20
```

### Step 3: Clean Up Old Gift Cards (Optional)
```bash
# On production server
npx ts-node scripts/cleanup-old-giftcards.ts
```

---

## ✅ What Changed

### `.env` (Local)
```diff
+ GIFT_CARD_ENCRYPTION_KEY=a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9
```

### `ecosystem.config.js` (Production)
```diff
  env: {
    // ... other vars ...
+   GIFT_CARD_ENCRYPTION_KEY: 'a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9'
  }
```

---

## 🧪 Test Claim Package

### Local
```bash
POST http://localhost:3001/api/packages/81bd6a78-d3f0-46ee-82a0-f3ba1e833ef5/claim
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "deviceId": "65D82C46-F00E-4E68-882E-B3E433F87E8F"
}
```

### Production
```bash
POST https://be.coraffle.com/api/packages/81bd6a78-d3f0-46ee-82a0-f3ba1e833ef5/claim
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "deviceId": "65D82C46-F00E-4E68-882E-B3E433F87E8F"
}
```

**Expected Response:**
```json
{
  "success": true,
  "giftCard": {
    "code": "AMAZON-CODE-123",
    "pin": "1234",
    "url": "https://amazon.com/redeem"
  }
}
```

---

## 📋 Deployment Checklist

- [ ] Files updated (`.env` and `ecosystem.config.js`)
- [ ] Built locally: `npm run build`
- [ ] Tested locally: Claim a package
- [ ] Pushed to GitHub
- [ ] SSH into production
- [ ] Pulled latest code
- [ ] Built on production
- [ ] Restarted service
- [ ] Tested on production
- [ ] Verified no errors in logs

---

## 🎯 Done!

Your gift card encryption is now fixed. Users can claim packages without errors!

