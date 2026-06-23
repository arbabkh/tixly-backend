# New Authentication Endpoints

The following endpoints have been added to `/api/auth/`:

## 1. Verify Email OTP
**POST** `/api/auth/verify-email-otp`

Verifies an email OTP code for email verification.

**Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456"
}
```

**Response:**
```json
{
  "message": "Email verified successfully"
}
```

## 2. Google Sign In
**POST** `/api/auth/google`

Authenticate using Google OAuth.

**Request Body:**
```json
{
  "idToken": "google_id_token_here"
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
    "withdrawalThreshold": 100,
    "level": 1,
    "levelProgress": 0,
    "avatarUrl": "google_profile_image",
    "isBanned": false
  }
}
```

## 3. Apple Sign In
**POST** `/api/auth/apple`

Authenticate using Apple Sign In.

**Request Body:**
```json
{
  "identityToken": "apple_identity_token",
  "user": {
    "email": "user@example.com"
  }
}
```

**Response:** Same as Google Sign In

## 4. Forgot Password
**POST** `/api/auth/forgot-password`

Initiates password reset process by sending OTP to email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "If the email exists, a reset code has been sent"
}
```

## 5. Verify Password Reset OTP
**POST** `/api/auth/forgot-password/verify-otp`

Verifies password reset OTP and updates password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "new_secure_password"
}
```

**Response:**
```json
{
  "message": "Password updated successfully"
}
```

## 6. Change Password
**PUT** `/api/auth/change-password`

Changes password for authenticated users (requires auth token).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "old_password",
  "newPassword": "new_password"
}
```

**Response:**
```json
{
  "message": "Password changed successfully"
}
```

## Updated Registration Endpoint

The existing `/api/auth/register` endpoint now supports optional email verification:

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
    // user data
  },
  "emailVerificationSent": true
}
```

## Environment Variables Required

Add these to your `.env` file:

```env
# Email Service (for OTP sending)
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=noreply@tixly.com

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id

# Apple Sign In (if needed)
APPLE_CLIENT_ID=your_apple_client_id
```

## Database Changes

New model added to schema:
- `EmailOTP` - stores OTP codes for email verification and password reset
- `OTPType` enum - EMAIL_VERIFICATION, PASSWORD_RESET

## Dependencies Added

- `nodemailer` - for sending emails
- `@types/nodemailer` - TypeScript types
- `google-auth-library` - for Google OAuth verification

## Notes

1. **Apple Sign In**: The current implementation is simplified. For production, you'll need to implement proper Apple JWT verification.

2. **Email Service**: Currently configured for Gmail. You can change the service provider in `emailService.ts`.

3. **Security**: OTPs expire after 10 minutes and are marked as verified once used.

4. **Error Handling**: The forgot password endpoint doesn't reveal whether an email exists for security reasons.

5. **OAuth Users**: Users who sign in with Google/Apple will have empty passwords in the database.

All endpoints follow the same error response format and integrate with your existing authentication middleware.