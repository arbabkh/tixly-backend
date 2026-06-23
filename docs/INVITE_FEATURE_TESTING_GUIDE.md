# 🧪 Invite Feature Testing Guide

## ✅ Pre-Deployment Checklist

### 1. Database Migration
```bash
# Apply migration
npx prisma migrate deploy

# Verify tables created
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('InviteCode', 'Referral');"
```

### 2. Build Verification
```bash
npm run build
# Should complete with no errors
```

### 3. Start Server
```bash
npm start
# or with PM2
pm2 start dist/server.js --name tixly-be
```

---

## 🧪 API Testing

### Test 1: Generate Invite Code
```bash
curl -X POST http://localhost:3001/api/invites/generate-code \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "success": true,
  "code": "AC242F",
  "link": "https://vinty.app/invite/AC242F",
  "createdAt": "2025-10-21T10:00:00Z",
  "expiresAt": "2026-10-21T10:00:00Z",
  "usageCount": 0
}
```

---

### Test 2: Get My Invite Code
```bash
curl -X GET http://localhost:3001/api/invites/my-code \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "code": "AC242F",
  "link": "https://vinty.app/invite/AC242F",
  "createdAt": "2025-10-21T10:00:00Z",
  "expiresAt": "2026-10-21T10:00:00Z",
  "usageCount": 0
}
```

---

### Test 3: Sign Up with Invite Code
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "password123",
    "username": "newuser",
    "inviteCode": "AC242F"
  }'
```

**Expected Response:**
```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": {
    "id": "...",
    "email": "newuser@example.com",
    "username": "newuser",
    "tickets": 2,
    ...
  }
}
```

---

### Test 4: Get Referral Stats
```bash
curl -X GET http://localhost:3001/api/invites/stats \
  -H "Authorization: Bearer REFERRER_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "totalReferrals": 1,
  "completedReferrals": 1,
  "pendingReferrals": 0,
  "ticketsEarned": 50
}
```

---

### Test 5: Get Referral List
```bash
curl -X GET http://localhost:3001/api/invites/referrals \
  -H "Authorization: Bearer REFERRER_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "referrals": [
    {
      "username": "newuser",
      "status": "COMPLETED",
      "joinedAt": "2025-10-21T15:30:00Z",
      "invitedAt": "2025-10-21T10:00:00Z",
      "completedAt": "2025-10-21T15:30:00Z"
    }
  ],
  "count": 1
}
```

---

### Test 6: Validate Invite Code (Public)
```bash
curl -X GET http://localhost:3001/api/invites/validate/AC242F
```

**Expected Response (Valid):**
```json
{
  "success": true,
  "valid": true,
  "code": "AC242F"
}
```

**Expected Response (Invalid):**
```json
{
  "success": false,
  "valid": false,
  "message": "Invite code not found or expired"
}
```

---

## 🔍 Database Verification

### Check Invite Codes
```sql
SELECT * FROM "InviteCode" WHERE "userId" = 'USER_ID';
```

### Check Referrals
```sql
SELECT * FROM "Referral" WHERE "referrerId" = 'USER_ID';
```

### Check User Referral Count
```sql
SELECT "totalReferrals" FROM "User" WHERE "id" = 'USER_ID';
```

### Check Tickets Awarded
```sql
SELECT COUNT(*) FROM "Ticket" WHERE "userId" = 'USER_ID' AND "source" = 'REFERRAL';
```

---

## 🎯 Integration Testing

### 1. Mission Progress
After referral signup, check if mission progress updated:
```sql
SELECT * FROM "UserMissionProgress" 
WHERE "userId" = 'REFERRER_ID' 
AND "mission"."action" = 'INVITE';
```

### 2. Badge Progress
Check if badge progress updated:
```sql
SELECT * FROM "UserBadge" 
WHERE "userId" = 'REFERRER_ID' 
AND "badge"."category" = 'SOCIAL_REFERRALS';
```

### 3. Ticket Rewards
Verify referrer received tickets:
```sql
SELECT COUNT(*) FROM "Ticket" 
WHERE "userId" = 'REFERRER_ID' 
AND "source" = 'REFERRAL';
```

---

## ⚠️ Error Testing

### Test Invalid Code Format
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "inviteCode": "INVALID"
  }'
```

**Expected:** Error response

### Test Expired Code
Create a code, manually set expiresAt to past date, then try to use it.

### Test Duplicate Referral
Try to sign up same user twice with different codes.

**Expected:** Error - "User already has a referral"

---

## 📊 Monitoring

### Check Logs
```bash
pm2 logs tixly-be
```

### Monitor Referral Processing
Look for logs like:
```
✅ Referral processed for user USER_ID with code CODE
✅ Referral completed: REFERRER_ID referred REFEREE_ID
```

---

## 🚀 Production Deployment

### 1. Apply Migration
```bash
ssh root@srv777326
cd /home/tixly/tixly-backend
npx prisma migrate deploy
```

### 2. Generate Client
```bash
npx prisma generate
```

### 3. Build
```bash
npm run build
```

### 4. Restart Service
```bash
pm2 restart tixly-be
```

### 5. Verify
```bash
pm2 status
pm2 logs tixly-be
```

---

## ✅ Final Checklist

- [ ] Database migration applied
- [ ] Prisma client regenerated
- [ ] Build successful (no errors)
- [ ] Server starts without errors
- [ ] Generate code endpoint works
- [ ] Get code endpoint works
- [ ] Sign up with code works
- [ ] Referral created in database
- [ ] Referrer gets tickets
- [ ] Mission progress updated
- [ ] Badge progress updated
- [ ] Stats endpoint works
- [ ] Referrals list endpoint works
- [ ] Validate code endpoint works
- [ ] Error handling works
- [ ] Logs show referral processing

---

**All tests passed? Ready for production!** 🚀

