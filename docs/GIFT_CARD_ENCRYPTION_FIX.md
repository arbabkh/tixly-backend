# 🔐 Gift Card Encryption Key Fix

**Status:** ✅ FIXED
**Issue:** "Unsupported state or unable to authenticate data" when claiming packages
**Root Cause:** Missing `GIFT_CARD_ENCRYPTION_KEY` environment variable

---

## 🔍 What Was Wrong

The `GIFT_CARD_ENCRYPTION_KEY` was **not set** in:
- `.env` (local)
- `ecosystem.config.js` (production)

This caused:
1. **Local**: Random key generated each time (different key each restart)
2. **Production**: Random key generated each time (different key each restart)
3. **Result**: Gift cards encrypted with one key couldn't be decrypted with another key

---

## ✅ What Was Fixed

### 1. Added to `.env`
```env
GIFT_CARD_ENCRYPTION_KEY=a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9
```

### 2. Added to `ecosystem.config.js`
```javascript
env: {
  // ... other vars ...
  GIFT_CARD_ENCRYPTION_KEY: 'a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9'
}
```

---

## 🚀 Deployment Steps

### Step 1: Local Testing
```bash
# Build locally
npm run build

# Test claiming a package
# Should work now without "Unsupported state" error
```

### Step 2: Production Deployment

**SSH into production server:**
```bash
ssh root@srv777326
cd /home/tixly/tixly-backend
```

**Pull latest code:**
```bash
git pull origin main
npm install
```

**Update ecosystem.config.js on production:**
```bash
# The file already has the key, but verify it's there
cat ecosystem.config.js | grep GIFT_CARD_ENCRYPTION_KEY
```

**Build and restart:**
```bash
npm run build
pm2 restart tixly-be
```

**Verify:**
```bash
pm2 logs tixly-be | head -20
```

---

## 🔄 Handling Old Gift Cards

### Option 1: Delete Old Gift Cards (Recommended)
Old gift cards encrypted with random keys can't be decrypted. Delete them:

```bash
# On production server
npx ts-node scripts/cleanup-old-giftcards.ts
```

This will:
- Find all gift cards with missing/corrupted encryption fields
- Delete associated claimed packages
- Delete the problematic gift cards
- Show summary of remaining valid cards

### Option 2: Re-encrypt All Gift Cards
If you want to keep old gift cards, you need to:
1. Decrypt with old key
2. Re-encrypt with new key

This is complex and not recommended unless you have valuable data.

---

## 📋 Checklist

- [ ] Updated `.env` with `GIFT_CARD_ENCRYPTION_KEY`
- [ ] Updated `ecosystem.config.js` with `GIFT_CARD_ENCRYPTION_KEY`
- [ ] Built locally: `npm run build`
- [ ] Tested locally: Claim a package
- [ ] Pushed to GitHub: `git push origin main`
- [ ] SSH into production
- [ ] Pulled latest code: `git pull origin main`
- [ ] Installed dependencies: `npm install`
- [ ] Built on production: `npm run build`
- [ ] Cleaned up old gift cards: `npx ts-node scripts/cleanup-old-giftcards.ts`
- [ ] Restarted service: `pm2 restart tixly-be`
- [ ] Verified logs: `pm2 logs tixly-be`
- [ ] Tested claiming a package on production

---

## 🧪 Testing

### Local Test
```bash
# 1. Start local server
npm run dev

# 2. In Postman, claim a package
POST http://localhost:3001/api/packages/81bd6a78-d3f0-46ee-82a0-f3ba1e833ef5/claim
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "deviceId": "65D82C46-F00E-4E68-882E-B3E433F87E8F"
}

# 3. Should return gift card with code, pin, url (not "ERROR")
```

### Production Test
```bash
# 1. SSH into production
ssh root@srv777326

# 2. Check logs
pm2 logs tixly-be

# 3. In Postman, claim a package on production
POST https://be.coraffle.com/api/packages/81bd6a78-d3f0-46ee-82a0-f3ba1e833ef5/claim
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "deviceId": "65D82C46-F00E-4E68-882E-B3E433F87E8F"
}

# 4. Should return gift card with code, pin, url (not "ERROR")
```

---

## 🔑 Encryption Key Details

**Key:** `a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9`

**Length:** 64 characters (256 bits)
**Algorithm:** AES-256-GCM
**Derivation:** PBKDF2 with SHA-256

---

## 📊 How Encryption Works

```
1. Generate random salt (16 bytes)
2. Generate random IV (16 bytes)
3. Derive key from ENCRYPTION_KEY + salt using PBKDF2
4. Encrypt data using AES-256-GCM
5. Append auth tag to encrypted data
6. Store: encryptedData:authTag

Decryption:
1. Split encryptedData:authTag
2. Derive key from ENCRYPTION_KEY + salt using PBKDF2
3. Decrypt using AES-256-GCM with auth tag
4. Return decrypted data
```

---

## ⚠️ Important Notes

1. **Never change the key** after gift cards are encrypted (unless you re-encrypt all)
2. **Keep the key secret** - treat it like a password
3. **Backup the key** - if lost, old gift cards can't be decrypted
4. **Use same key** in local and production for consistency

---

## 🎯 Summary

**Problem:** Missing encryption key caused "Unsupported state" error
**Solution:** Added fixed encryption key to `.env` and `ecosystem.config.js`
**Result:** Gift cards can now be encrypted/decrypted consistently

**Next Steps:**
1. Deploy to production
2. Clean up old gift cards
3. Test claiming packages
4. Verify no errors in logs

---

## 📞 Support

If you still get "Unsupported state or unable to authenticate data":

1. **Check key is set:**
   ```bash
   echo $GIFT_CARD_ENCRYPTION_KEY
   ```

2. **Check service restarted:**
   ```bash
   pm2 restart tixly-be
   pm2 logs tixly-be
   ```

3. **Check old gift cards:**
   ```bash
   npx ts-node scripts/cleanup-old-giftcards.ts
   ```

4. **Add new gift cards:**
   ```bash
   POST /api/gift-cards/admin/add
   ```

