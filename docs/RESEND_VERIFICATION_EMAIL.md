# 📧 Resend Verification Email Endpoint

## Overview
Allows users to request a new email verification OTP if they didn't receive it or it expired.

## Endpoint Details

**POST** `/api/auth/resend-verification-email`

**Authentication**: Not required

**Rate Limiting**: 2 minutes cooldown between requests

---

## Request

### Body Parameters

```json
{
  "email": "user@example.com"
}
```

| Parameter | Type   | Required | Description                      |
|-----------|--------|----------|----------------------------------|
| email     | string | Yes      | Email address to verify          |

---

## Response Examples

### ✅ Success Response (200)

```json
{
  "success": true,
  "message": "Verification code sent successfully",
  "expiresIn": 600
}
```

**Note**: OTP expires in 10 minutes (600 seconds)

---

### ❌ Error Responses

#### 1. Missing Email (400)
```json
{
  "error": "Email is required"
}
```

#### 2. Already Verified (400)
```json
{
  "error": "Email is already verified",
  "isVerified": true
}
```

#### 3. Rate Limited (429)
```json
{
  "error": "Please wait 2 minutes before requesting another verification code",
  "retryAfter": 120
}
```

#### 4. Server Error (500)
```json
{
  "error": "Failed to send verification email"
}
```

---

## Security Features

### 🔒 Email Enumeration Protection
For non-existent emails, returns success message:
```json
{
  "message": "If the email exists and is not verified, a verification code has been sent"
}
```

This prevents attackers from discovering which emails are registered.

### ⏱️ Rate Limiting
- **Cooldown**: 2 minutes between requests per email
- **Purpose**: Prevent spam and abuse
- **Implementation**: Checks last OTP creation timestamp

### 🔐 OTP Security
- **Length**: 6 digits
- **Expiration**: 10 minutes
- **Type**: EMAIL_VERIFICATION
- **One-time use**: Marked as verified after successful use

---

## Usage Flow

### Frontend Implementation

```typescript
// 1. User clicks "Resend Verification Code"
const resendVerification = async (email: string) => {
  try {
    const response = await fetch('/api/auth/resend-verification-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (response.ok) {
      // Success
      toast.success('Verification code sent! Check your email.');
      startCountdown(120); // 2-minute cooldown timer
    } else if (response.status === 429) {
      // Rate limited
      toast.error(`Please wait ${data.retryAfter} seconds before trying again`);
    } else if (response.status === 400 && data.isVerified) {
      // Already verified
      toast.info('Your email is already verified!');
      navigateToHome();
    } else {
      // Other errors
      toast.error(data.error || 'Failed to send verification code');
    }
  } catch (error) {
    console.error('Resend verification error:', error);
    toast.error('Network error. Please try again.');
  }
};

// 2. User enters OTP
const verifyEmail = async (email: string, otp: string) => {
  const response = await fetch('/api/auth/verify-email-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp })
  });

  const data = await response.json();

  if (response.ok) {
    toast.success('Email verified successfully!');
    // Update user state
    setUser({ ...user, isVerified: true });
    navigateToHome();
  } else {
    toast.error(data.error || 'Invalid or expired code');
  }
};
```

---

## Complete Verification Flow

### Step-by-Step Process

```
1. User Registration
   ├─> POST /api/auth/register (with sendEmailVerification: true)
   └─> Receives OTP via email

2. User Didn't Receive Email OR OTP Expired
   ├─> POST /api/auth/resend-verification-email
   ├─> Wait 2 minutes before allowing another resend
   └─> Receives new OTP via email

3. User Enters OTP
   ├─> POST /api/auth/verify-email-otp
   ├─> OTP validated
   ├─> User.isVerified set to true
   └─> Success response

4. Future Logins
   └─> isVerified: true in login response
```

---

## UI/UX Recommendations

### Verification Prompt
```tsx
<VerificationBanner show={!user.isVerified}>
  <Icon name="email" />
  <div>
    <h4>Verify Your Email</h4>
    <p>We sent a verification code to {user.email}</p>
  </div>
  <div>
    <Button onClick={openVerificationModal}>Enter Code</Button>
    <Button 
      variant="text" 
      onClick={() => resendVerification(user.email)}
      disabled={cooldown > 0}
    >
      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
    </Button>
  </div>
</VerificationBanner>
```

### Verification Modal
```tsx
<Modal open={showVerificationModal}>
  <h2>Enter Verification Code</h2>
  <p>Enter the 6-digit code sent to {user.email}</p>
  
  <OTPInput 
    length={6}
    value={otp}
    onChange={setOtp}
    onComplete={(code) => verifyEmail(user.email, code)}
  />
  
  <Timer>Code expires in {timeLeft}</Timer>
  
  <Button onClick={() => resendVerification(user.email)}>
    Didn't receive code? Resend
  </Button>
</Modal>
```

---

## Testing

### Test Cases

#### 1. Valid Resend Request
```bash
curl -X POST http://localhost:3001/api/auth/resend-verification-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Expected: 200 + success message
```

#### 2. Already Verified Email
```bash
curl -X POST http://localhost:3001/api/auth/resend-verification-email \
  -H "Content-Type: application/json" \
  -d '{"email": "verified@example.com"}'

# Expected: 400 + "Email is already verified"
```

#### 3. Rate Limiting
```bash
# Send first request
curl -X POST http://localhost:3001/api/auth/resend-verification-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Immediately send second request
curl -X POST http://localhost:3001/api/auth/resend-verification-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Expected: 429 + rate limit message
```

#### 4. Non-Existent Email
```bash
curl -X POST http://localhost:3001/api/auth/resend-verification-email \
  -H "Content-Type: application/json" \
  -d '{"email": "nonexistent@example.com"}'

# Expected: 200 + generic message (security)
```

---

## Database Records

### EmailOTP Table
```sql
-- Check pending verification OTPs
SELECT * FROM "EmailOTP" 
WHERE email = 'user@example.com' 
  AND type = 'EMAIL_VERIFICATION'
  AND verified = false
ORDER BY "createdAt" DESC;

-- Check rate limiting
SELECT "createdAt", 
       NOW() - "createdAt" as age,
       CASE 
         WHEN NOW() - "createdAt" < INTERVAL '2 minutes' THEN 'Rate Limited'
         ELSE 'Can Send'
       END as status
FROM "EmailOTP"
WHERE email = 'user@example.com'
  AND type = 'EMAIL_VERIFICATION'
ORDER BY "createdAt" DESC
LIMIT 1;
```

---

## Related Endpoints

| Endpoint | Purpose |
|----------|---------|
| `POST /api/auth/register` | Initial registration with optional email verification |
| `POST /api/auth/verify-email-otp` | Verify the OTP code |
| `POST /api/auth/resend-verification-email` | **This endpoint** - Resend OTP |
| `POST /api/auth/login` | Login and check `isVerified` status |

---

## Production Checklist

- [ ] Email service configured (SMTP)
- [ ] Rate limiting tested
- [ ] Error handling tested
- [ ] Email templates reviewed
- [ ] Monitoring/logging set up
- [ ] Spam filter rules configured
- [ ] Frontend UI/UX implemented
- [ ] Analytics tracking added
- [ ] User education (help docs)

---

**Status**: ✅ Live
**Last Updated**: October 1, 2025
