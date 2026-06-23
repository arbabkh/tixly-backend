# 📱 Client Routing Guide - isNewUser Flag

## Quick Summary

Use the `isNewUser` flag from Google/Apple sign-in response to decide where to route the user:

```javascript
if (response.isNewUser) {
  // New user → Show invite code screen
  navigate('/invite-code');
} else {
  // Existing user → Show home page
  navigate('/home');
}
```

---

## 🔄 Complete Flow

### Step 1: Google Sign-In

```javascript
const handleGoogleSignIn = async (googleToken) => {
  const response = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: googleToken })
  });

  const data = await response.json();
  // data.isNewUser = true or false
  // data.accessToken = JWT token
  // data.user = user object
};
```

### Step 2: Check isNewUser

```javascript
if (data.isNewUser) {
  // NEW USER - Show invite code screen
  navigate('/invite-code', { 
    state: { accessToken: data.accessToken } 
  });
} else {
  // EXISTING USER - Show home page
  navigate('/home');
}
```

### Step 3: Store Tokens

```javascript
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);
localStorage.setItem('user', JSON.stringify(data.user));
```

---

## 💻 React Implementation

### Complete Component

```jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function AuthHandler() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async (googleToken) => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: googleToken })
      });

      if (!response.ok) {
        throw new Error('Sign-in failed');
      }

      const data = await response.json();

      // Store tokens
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Route based on isNewUser
      if (data.isNewUser) {
        // New user - show invite code screen
        navigate('/invite-code');
      } else {
        // Existing user - go to home
        navigate('/home');
      }
    } catch (err) {
      setError(err.message);
      console.error('Sign-in error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async (appleToken) => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/apple', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identityToken: appleToken,
          user: { email: userEmail }
        })
      });

      if (!response.ok) {
        throw new Error('Sign-in failed');
      }

      const data = await response.json();

      // Store tokens
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Route based on isNewUser
      if (data.isNewUser) {
        navigate('/invite-code');
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.message);
      console.error('Sign-in error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={() => handleGoogleSignIn(googleToken)}>
        {loading ? 'Signing in...' : 'Sign in with Google'}
      </button>
      <button onClick={() => handleAppleSignIn(appleToken)}>
        {loading ? 'Signing in...' : 'Sign in with Apple'}
      </button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}
```

---

## 🎯 Routing Logic

### Decision Tree

```
Sign-in Response
    ↓
Check isNewUser
    ├─ true → /invite-code
    │         (Show invite code screen)
    │         User can apply code or skip
    │         Then go to /home
    │
    └─ false → /home
              (Show home page directly)
              No invite code screen
```

---

## 📊 Response Examples

### New User Response
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "isNewUser": true,
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "username": "SparkTiger42",
    "tickets": 2,
    "level": 1,
    "levelProgress": 0,
    "avatarUrl": "https://...",
    "isBanned": false,
    "isVerified": true
  }
}
```

### Existing User Response
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "isNewUser": false,
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "username": "SparkTiger42",
    "tickets": 150,
    "level": 5,
    "levelProgress": 45.5,
    "avatarUrl": "https://...",
    "isBanned": false,
    "isVerified": true
  }
}
```

---

## 🎁 Invite Code Screen Flow

### For New Users (isNewUser: true)

```
1. User signs in with Google/Apple
2. isNewUser = true
3. Navigate to /invite-code
4. Show screen:
   ┌─────────────────────────────┐
   │  Welcome! 🎉                │
   │  You have 2 tickets         │
   │                             │
   │  Have an invite code?       │
   │  ┌───────────────────────┐  │
   │  │ Enter code (optional) │  │
   │  └───────────────────────┘  │
   │  [Apply Code]  [Skip]       │
   └─────────────────────────────┘
5. User can:
   - Apply code → +25 tickets
   - Skip → Go to home with 2 tickets
```

---

## 🏠 Home Page Flow

### For Existing Users (isNewUser: false)

```
1. User signs in with Google/Apple
2. isNewUser = false
3. Navigate to /home
4. Show home page directly
5. No invite code screen
```

---

## 🔐 Token Storage

```javascript
// After successful sign-in
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);
localStorage.setItem('user', JSON.stringify(data.user));

// Use in API calls
const headers = {
  'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
};
```

---

## ⚠️ Error Handling

```javascript
try {
  const response = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: googleToken })
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('Sign-in error:', error.error);
    // Show error to user
    return;
  }

  const data = await response.json();
  // Continue with routing...
} catch (error) {
  console.error('Network error:', error);
  // Show error to user
}
```

---

## 🧪 Testing Checklist

- [ ] New user with Google → isNewUser: true
- [ ] New user with Apple → isNewUser: true
- [ ] Existing user with Google → isNewUser: false
- [ ] Existing user with Apple → isNewUser: false
- [ ] Tokens stored correctly
- [ ] Routing works correctly
- [ ] Invite code screen shows for new users
- [ ] Home page shows for existing users
- [ ] Error handling works

---

## 📝 Summary

| Scenario | isNewUser | Route | Action |
|----------|-----------|-------|--------|
| New user signs up | true | /invite-code | Show invite code screen |
| Existing user logs in | false | /home | Show home page |

---

## 💡 Tips

✅ Always check `isNewUser` before routing
✅ Store tokens immediately after sign-in
✅ Handle errors gracefully
✅ Show loading state during sign-in
✅ Test with both new and existing accounts

