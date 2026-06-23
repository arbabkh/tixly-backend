# 🎯 Google/Apple Sign-In: isNewUser Property

## Overview

Added `isNewUser` property to Google and Apple sign-in responses to distinguish between new user registration and existing user login.

---

## 🎯 Problem Solved

**Before:** Both signup and login used the same endpoint (`/auth/google` or `/auth/apple`), so the client couldn't tell if it was a new user or existing user.

**After:** Response includes `isNewUser` flag:
- `isNewUser: true` → New user (show invite code screen)
- `isNewUser: false` → Existing user (show home page)

---

## 📋 Implementation

### Google Sign-In
**Endpoint:** `POST /api/auth/google`

**Response (New User):**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "isNewUser": true,
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "generated_username",
    "tickets": 2,
    "level": 1,
    "levelProgress": 0,
    "avatarUrl": "google_profile_image_url",
    "isBanned": false,
    "isVerified": true
  }
}
```

**Response (Existing User):**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "isNewUser": false,
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "existing_username",
    "tickets": 150,
    "level": 5,
    "levelProgress": 45.5,
    "avatarUrl": "google_profile_image_url",
    "isBanned": false,
    "isVerified": true
  }
}
```

---

### Apple Sign-In
**Endpoint:** `POST /api/auth/apple`

**Response (New User):**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "isNewUser": true,
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "generated_username",
    "tickets": 2,
    "level": 1,
    "levelProgress": 0,
    "isBanned": false,
    "isVerified": true
  }
}
```

**Response (Existing User):**
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "isNewUser": false,
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "username": "existing_username",
    "tickets": 150,
    "level": 5,
    "levelProgress": 45.5,
    "isBanned": false,
    "isVerified": true
  }
}
```

---

## 🔄 Client Implementation

### JavaScript/React Example

```javascript
// Sign in with Google
const googleResponse = await fetch('/api/auth/google', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    idToken: googleToken
  })
});

const { accessToken, isNewUser, user } = await googleResponse.json();

// Store tokens
localStorage.setItem('accessToken', accessToken);

// Route based on isNewUser
if (isNewUser) {
  // New user - show invite code screen
  navigate('/invite-code', { state: { accessToken } });
} else {
  // Existing user - go to home
  navigate('/home');
}
```

### React Component Example

```jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function GoogleSignIn() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async (googleToken) => {
    setLoading(true);
    try {
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: googleToken })
      });

      const { accessToken, isNewUser, user } = await response.json();

      // Store tokens
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      // Route based on isNewUser
      if (isNewUser) {
        // Show invite code screen for new users
        navigate('/invite-code');
      } else {
        // Go directly to home for existing users
        navigate('/home');
      }
    } catch (error) {
      console.error('Sign-in failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={() => handleGoogleSignIn(googleToken)}>
      {loading ? 'Signing in...' : 'Sign in with Google'}
    </button>
  );
}
```

---

## 🎯 User Flow

### New User (isNewUser: true)
```
1. User clicks "Sign in with Google/Apple"
2. OAuth flow completes
3. Backend creates new user account
4. Response includes isNewUser: true
5. Client shows invite code screen
6. User can apply invite code (optional)
7. User proceeds to home
```

### Existing User (isNewUser: false)
```
1. User clicks "Sign in with Google/Apple"
2. OAuth flow completes
3. Backend finds existing user
4. Response includes isNewUser: false
5. Client shows home page directly
6. No invite code screen
```

---

## 📊 Response Comparison

| Property | New User | Existing User |
|----------|----------|---------------|
| `isNewUser` | `true` | `false` |
| `user.tickets` | 2 | Variable |
| `user.level` | 1 | Variable |
| `user.levelProgress` | 0 | Variable |

---

## 🔧 Files Modified

**File:** `src/modules/auth/controller.ts`

### Changes:
1. **Google Sign-In (googleSignIn function)**
   - Added: `const isNewUser = !user;` (line 420)
   - Added: `isNewUser` to response (line 464)

2. **Apple Sign-In (appleSignIn function)**
   - Added: `const isNewUser = !user;` (line 509)
   - Added: `isNewUser` to response (line 551)

---

## ✅ Build Status

✅ **TypeScript compilation: SUCCESS**
- No errors
- No warnings
- Ready for deployment

---

## 🚀 Deployment

```bash
# Build
npm run build

# Restart
pm2 restart tixly-be
```

---

## 🧪 Testing

### Test Case 1: New User with Google
```
1. Use new Google account
2. Sign in with Google
3. Verify response includes isNewUser: true
4. Verify user gets 2 tickets
5. Verify invite code screen shows
```

### Test Case 2: Existing User with Google
```
1. Use existing Google account
2. Sign in with Google
3. Verify response includes isNewUser: false
4. Verify user data is correct
5. Verify home page shows directly
```

### Test Case 3: New User with Apple
```
1. Use new Apple account
2. Sign in with Apple
3. Verify response includes isNewUser: true
4. Verify user gets 2 tickets
5. Verify invite code screen shows
```

### Test Case 4: Existing User with Apple
```
1. Use existing Apple account
2. Sign in with Apple
3. Verify response includes isNewUser: false
4. Verify user data is correct
5. Verify home page shows directly
```

---

## 📝 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/google` | Google sign-in/signup |
| POST | `/api/auth/apple` | Apple sign-in/signup |
| POST | `/api/invites/apply-code` | Apply invite code (after signup) |

---

## 💡 Key Points

✅ **Unified endpoint** - Same endpoint for signup and login
✅ **Client-side routing** - Client decides where to navigate
✅ **New user detection** - `isNewUser` flag indicates new account
✅ **Backward compatible** - Existing clients can ignore `isNewUser`
✅ **Simple implementation** - Just checks if user exists

---

## 🎯 Next Steps

1. **Update client apps** to check `isNewUser` flag
2. **Route to invite code screen** if `isNewUser: true`
3. **Route to home page** if `isNewUser: false`
4. **Test thoroughly** with both new and existing users
5. **Deploy** to production

---

## 📞 Support

For questions or issues:
- Check the response structure in examples above
- Verify `isNewUser` is present in response
- Test with both new and existing accounts
- Check browser console for errors

