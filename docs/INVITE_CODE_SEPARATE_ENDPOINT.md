# 🎯 Invite Code Integration - Separate Endpoint (Option 2)

## Overview

Users can now apply an invite code **after signup** using a dedicated endpoint. This approach is more flexible and allows users to add referral codes at any time.

---

## 📋 Signup Flows (Unchanged)

### 1️⃣ Email/Password Registration

**Endpoint:** `POST /api/auth/register`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "username": "optional_username",
  "sendEmailVerification": true
}
```

**Response:**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "generated_username",
    "balance": 0,
    "tickets": 2,
    "level": 1,
    "levelProgress": 0,
    "isBanned": false,
    "isVerified": false
  },
  "emailVerificationSent": true
}
```

**Initial Tickets:** 2 (signup bonus only)

---

### 2️⃣ Google Sign-In

**Endpoint:** `POST /api/auth/google`

**Request Body:**
```json
{
  "idToken": "google_id_token_or_access_token",
  "accessToken": "google_access_token"
}
```

**Response:**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "generated_username",
    "balance": 0,
    "tickets": 2,
    "level": 1,
    "levelProgress": 0,
    "avatarUrl": "google_profile_image_url",
    "isBanned": false,
    "isVerified": true
  }
}
```

**Initial Tickets:** 2 (signup bonus only)

---

### 3️⃣ Apple Sign-In

**Endpoint:** `POST /api/auth/apple`

**Request Body:**
```json
{
  "identityToken": "apple_identity_token",
  "user": {
    "email": "user@example.com"
  }
}
```

**Response:** Same as Google Sign-In

**Initial Tickets:** 2 (signup bonus only)

---

## 🎁 Apply Invite Code (NEW ENDPOINT)

### Apply Invite Code After Signup

**Endpoint:** `POST /api/invites/apply-code`

**Authentication:** Required (Bearer token)

**Request Body:**
```json
{
  "inviteCode": "AC242F"
}
```

**Parameters:**
- `inviteCode` (required): 6-character referral code (e.g., "AC242F")

**Response (Success):**
```json
{
  "success": true,
  "message": "Invite code applied successfully",
  "ticketsAwarded": 25
}
```

**Response (Error - Invalid Code):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Invite code not found"
}
```

**Response (Error - Already Has Referral):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "User already has a referral"
}
```

**Response (Error - Code Expired):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Invite code has expired"
}
```

---

## 🔄 Complete User Flow

### Step 1: User Signs Up
```javascript
const signupResponse = await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { accessToken, user } = await signupResponse.json();
console.log(`User created with ${user.tickets} tickets`); // 2 tickets
```

### Step 2: User Applies Invite Code (Optional)
```javascript
const applyCodeResponse = await fetch('/api/invites/apply-code', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${accessToken}`
  },
  body: JSON.stringify({
    inviteCode: 'AC242F'
  })
});

const result = await applyCodeResponse.json();
if (result.success) {
  console.log(`✅ Referral applied! Awarded ${result.ticketsAwarded} tickets`);
  // User now has 27 tickets (2 + 25)
} else {
  console.error(`❌ Error: ${result.message}`);
}
```

---

## ✅ Invite Code Validation

The system validates:
- ✅ Code format (6 alphanumeric characters)
- ✅ Code exists in database
- ✅ Code is active
- ✅ Code hasn't expired (1 year from creation)
- ✅ User doesn't already have a referral
- ✅ Only processes for users who haven't used a code yet

**Error Handling:**
- Invalid format → 400 Bad Request
- Code not found → 400 Bad Request
- Code expired → 400 Bad Request
- User already has referral → 400 Bad Request
- Server error → 500 Internal Server Error

---

## 🎁 Referral Rewards

When a valid invite code is applied:

**Referrer (Code Creator):**
- Receives 25 tickets
- Ticket source: `REFERRAL`
- Referral count incremented

**Referee (User Applying Code):**
- Receives 25 tickets (in addition to 2 signup bonus)
- Ticket source: `REFERRAL_SIGNUP`
- Total tickets after applying code: 27

---

## 📊 Database Changes

**Referral Record Created:**
```
Referral {
  inviteCodeId: "code_id",
  referrerId: "referrer_user_id",
  refereeId: "user_id",
  status: "COMPLETED",
  completedAt: "2025-11-03T..."
}
```

**Tickets Created:**
- 2 tickets for signup bonus (source: `SIGNUP_BONUS`) - created at signup
- 25 tickets for referrer (source: `REFERRAL`) - created when code applied
- 25 tickets for referee (source: `REFERRAL_SIGNUP`) - created when code applied

---

## 🚀 Deployment Notes

1. Rebuild the application:
   ```bash
   npm run build
   ```

2. Restart the server:
   ```bash
   pm2 restart tixly-be
   ```

3. Test the flow:
   - Sign up a new user
   - Get an invite code from another user
   - Apply the code using the new endpoint
   - Verify tickets are awarded

---

## 📝 API Endpoints Summary

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/auth/register` | No | Email/password signup |
| POST | `/api/auth/google` | No | Google sign-in |
| POST | `/api/auth/apple` | No | Apple sign-in |
| **POST** | **`/api/invites/apply-code`** | **Yes** | **Apply invite code** |
| POST | `/api/invites/generate-code` | Yes | Generate new invite code |
| GET | `/api/invites/my-code` | Yes | Get user's invite code |
| GET | `/api/invites/stats` | Yes | Get referral statistics |
| GET | `/api/invites/referrals` | Yes | Get list of referrals |
| GET | `/api/invites/validate/:code` | No | Validate invite code |

---

## ✨ Benefits of Option 2

✅ **Simpler signup flow** - No need to handle invite codes during signup
✅ **More flexible** - Users can apply codes anytime after signup
✅ **Better UX** - Separate step for referral (optional)
✅ **Easier to test** - Signup and referral are independent
✅ **Backward compatible** - Existing signup flows unchanged

---

## 🔗 Related Documentation

- See `INVITE_CODE_SIGNUP_FLOW.md` for Option 1 (invite code during signup)
- See `src/modules/invites/service.ts` for referral logic
- See `src/modules/invites/controller.ts` for endpoint implementations

