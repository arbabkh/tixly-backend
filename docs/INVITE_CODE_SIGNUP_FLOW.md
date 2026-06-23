# 🎯 Invite Code Integration in Signup Flow

## Overview

Users can now provide an invite code during signup across all three authentication methods:
1. **Email/Password Registration**
2. **Google Sign-In**
3. **Apple Sign-In**

The invite code is **optional** and only processed for **new users**.

---

## 📋 Signup Flows

### 1️⃣ Email/Password Registration

**Endpoint:** `POST /api/auth/register`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "username": "optional_username",
  "inviteCode": "AC242F",
  "sendEmailVerification": true
}
```

**Parameters:**
- `email` (required): User's email
- `password` (required): Password (min 6 characters)
- `username` (optional): Custom username (auto-generated if not provided)
- `inviteCode` (optional): 6-character referral code (e.g., "AC242F")
- `sendEmailVerification` (optional): Send OTP for email verification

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
    "tickets": 27,
    "level": 1,
    "levelProgress": 0,
    "isBanned": false,
    "isVerified": false
  },
  "emailVerificationSent": true
}
```

**Ticket Breakdown:**
- 2 tickets: Signup bonus
- 25 tickets: Referral reward (if valid invite code provided)

---

### 2️⃣ Google Sign-In

**Endpoint:** `POST /api/auth/google`

**Request Body:**
```json
{
  "idToken": "google_id_token_or_access_token",
  "accessToken": "google_access_token",
  "inviteCode": "AC242F"
}
```

**Parameters:**
- `idToken` (required): Google ID token or access token
- `accessToken` (optional): Alternative Google access token
- `inviteCode` (optional): 6-character referral code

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
    "tickets": 27,
    "level": 1,
    "levelProgress": 0,
    "avatarUrl": "google_profile_image_url",
    "isBanned": false,
    "isVerified": true
  }
}
```

**Notes:**
- Email is pre-verified (OAuth)
- Avatar is set from Google profile picture
- Invite code only processed for new users

---

### 3️⃣ Apple Sign-In

**Endpoint:** `POST /api/auth/apple`

**Request Body:**
```json
{
  "identityToken": "apple_identity_token",
  "user": {
    "email": "user@example.com"
  },
  "inviteCode": "AC242F"
}
```

**Parameters:**
- `identityToken` (required): Apple identity token
- `user.email` (required): User's email from Apple
- `inviteCode` (optional): 6-character referral code

**Response:** Same as Google Sign-In

---

## 🎁 Referral Rewards

When a valid invite code is provided during signup:

**Referrer (Code Creator):**
- Receives 25 tickets
- Ticket source: `REFERRAL`
- Referral count incremented

**Referee (New User):**
- Receives 25 tickets (in addition to 2 signup bonus)
- Ticket source: `REFERRAL_SIGNUP`
- Total initial tickets: 27

---

## ✅ Invite Code Validation

The system validates:
- ✅ Code format (6 alphanumeric characters)
- ✅ Code exists in database
- ✅ Code is active
- ✅ Code hasn't expired (1 year from creation)
- ✅ User doesn't already have a referral
- ✅ Only processes for new users (not existing users)

**Error Handling:**
- Invalid format → Logged but doesn't fail signup
- Code not found → Logged but doesn't fail signup
- Code expired → Logged but doesn't fail signup
- User already has referral → Logged but doesn't fail signup

---

## 🔄 Client Implementation Example

### Email/Password Flow
```javascript
// Step 1: User signs up with invite code
const response = await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123',
    inviteCode: 'AC242F'
  })
});

const data = await response.json();
// User now has 27 tickets (2 + 25 from referral)
```

### Google Sign-In Flow
```javascript
// Step 1: Get Google token
const googleToken = await getGoogleToken();

// Step 2: Sign in with invite code
const response = await fetch('/api/auth/google', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    idToken: googleToken,
    inviteCode: 'AC242F'
  })
});

const data = await response.json();
// User now has 27 tickets (2 + 25 from referral)
```

---

## 📊 Database Changes

**Referral Record Created:**
```
Referral {
  inviteCodeId: "code_id",
  referrerId: "referrer_user_id",
  refereeId: "new_user_id",
  status: "COMPLETED",
  completedAt: "2025-11-03T..."
}
```

**Tickets Created:**
- 2 tickets for signup bonus (source: `SIGNUP_BONUS`)
- 25 tickets for referrer (source: `REFERRAL`)
- 25 tickets for referee (source: `REFERRAL_SIGNUP`)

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

3. Test all three signup methods with and without invite codes

---

## 📝 Summary

| Method | Invite Code Support | Email Verified | Avatar |
|--------|-------------------|-----------------|--------|
| Email/Password | ✅ Yes | Optional (OTP) | None |
| Google | ✅ Yes | Auto (OAuth) | Yes |
| Apple | ✅ Yes | Auto (OAuth) | None |

All methods now support optional invite codes during signup!

