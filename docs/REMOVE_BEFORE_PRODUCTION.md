# 🚨 REMOVE BEFORE PRODUCTION - Testing Features

## ⚠️ IMPORTANT: Security Features to Remove Before Production

The following testing features expose sensitive information and **MUST BE REMOVED** before deploying to production:

---

### 1. **OTP in Registration Response**
**File:** `/home/tixly/tixly-backend/src/modules/auth/controller.ts`

**Location:** Around line 127-158 in the `register` function

**What to remove:**
```typescript
// REMOVE THIS LINE:
let generatedOTP = null; // For testing purposes only - REMOVE IN PRODUCTION

// REMOVE THIS LINE:
generatedOTP = otp; // Store for testing - REMOVE IN PRODUCTION

// REMOVE THESE LINES:
// ⚠️ TESTING ONLY - REMOVE IN PRODUCTION ⚠️
...(sendEmailVerification && generatedOTP && { otp: generatedOTP }),
```

**After removal, the response should look like:**
```typescript
return res.status(201).json({
  accessToken,
  refreshToken,
  user: { ... },
  emailVerificationSent: sendEmailVerification || false,
  // OTP field removed ✅
});
```

---

### 2. **OTP in Forgot Password Response**
**File:** `/home/tixly/tixly-backend/src/modules/auth/controller.ts`

**Location:** Around line 540-545 in the `forgotPassword` function

**What to remove:**
```typescript
// REMOVE THESE LINES:
res.json({ 
  message: 'If the email exists, a reset code has been sent',
  // ⚠️ TESTING ONLY - REMOVE IN PRODUCTION ⚠️
  otp: otp  // <-- REMOVE THIS LINE
});
```

**After removal, the response should look like:**
```typescript
res.json({ 
  message: 'If the email exists, a reset code has been sent'
});
```

---

## 🔍 Why These Features Are Dangerous in Production

1. **Security Risk**: Exposing OTPs in API responses defeats the purpose of email verification
2. **Compliance**: Violates best practices for authentication systems
3. **Attack Vector**: Attackers could register accounts and immediately see OTPs without accessing email

---

## ✅ Production Checklist

Before deploying to production:

- [ ] Remove OTP from registration response
- [ ] Remove OTP from forgot password response
- [ ] Test registration flow (OTP should only be in email)
- [ ] Test forgot password flow (OTP should only be in email)
- [ ] Search codebase for "TESTING ONLY" comments
- [ ] Review all API responses for sensitive data exposure

---

## 🧪 Current Testing Flow

**Registration with Email Verification:**
```json
POST /api/auth/register
{
  "email": "test@example.com",
  "password": "password123",
  "sendEmailVerification": true
}

Response (TESTING ONLY):
{
  "accessToken": "...",
  "user": { ... },
  "emailVerificationSent": true,
  "otp": "123456"  ← Will be removed in production
}
```

**Forgot Password:**
```json
POST /api/auth/forgot-password
{
  "email": "test@example.com"
}

Response (TESTING ONLY):
{
  "message": "If the email exists, a reset code has been sent",
  "otp": "123456"  ← Will be removed in production
}
```

---

## 📝 How to Remove Before Production

Run this search in VS Code to find all testing features:
```
Search: "TESTING ONLY|REMOVE IN PRODUCTION"
Files: src/modules/auth/controller.ts
```

Or use grep:
```bash
cd /home/tixly/tixly-backend
grep -n "TESTING ONLY\|REMOVE IN PRODUCTION" src/modules/auth/controller.ts
```

---

**Last Updated:** October 1, 2025  
**Purpose:** Testing email verification without checking email inbox  
**Removal Required By:** Before production deployment
