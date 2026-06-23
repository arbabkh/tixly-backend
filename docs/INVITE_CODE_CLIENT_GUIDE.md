# 📱 Invite Code - Client Implementation Guide

## Quick Start

Users can now apply invite codes **after signup** using a simple 2-step flow.

---

## 🔄 Implementation Flow

### Step 1: User Signs Up (Existing Flow)

```javascript
// Email/Password
const signupResponse = await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { accessToken, user } = await signupResponse.json();
// user.tickets = 2 (signup bonus)
```

OR

```javascript
// Google Sign-In
const signupResponse = await fetch('/api/auth/google', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    idToken: googleToken
  })
});

const { accessToken, user } = await signupResponse.json();
// user.tickets = 2 (signup bonus)
```

OR

```javascript
// Apple Sign-In
const signupResponse = await fetch('/api/auth/apple', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    identityToken: appleToken,
    user: { email: 'user@example.com' }
  })
});

const { accessToken, user } = await signupResponse.json();
// user.tickets = 2 (signup bonus)
```

---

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
  console.log('✅ Code applied! +25 tickets awarded');
  // User now has 27 tickets (2 + 25)
} else {
  console.error('❌ Error:', result.message);
  // Handle error (invalid code, already has referral, etc.)
}
```

---

## 🎨 UI/UX Recommendations

### After Signup Screen

```
┌─────────────────────────────────┐
│  Welcome to Tixly! 🎉           │
│                                 │
│  You have 2 tickets             │
│                                 │
│  ┌─────────────────────────────┐│
│  │ Have an invite code?        ││
│  │ ┌───────────────────────────┐││
│  │ │ Enter code (e.g. AC242F) │││
│  │ └───────────────────────────┘││
│  │ [Apply Code]  [Skip]        ││
│  └─────────────────────────────┘│
│                                 │
│  [Continue to App]              │
└─────────────────────────────────┘
```

---

## 💻 React Example

```jsx
import { useState } from 'react';

export function InviteCodeForm({ accessToken, onSuccess }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleApplyCode = async () => {
    if (!code.trim()) {
      setError('Please enter an invite code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/invites/apply-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ inviteCode: code.toUpperCase() })
      });

      const result = await response.json();

      if (result.success) {
        onSuccess(result.ticketsAwarded);
      } else {
        setError(result.message || 'Failed to apply code');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="invite-form">
      <h2>Have an invite code?</h2>
      
      <input
        type="text"
        placeholder="Enter code (e.g. AC242F)"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        maxLength="6"
        disabled={loading}
      />

      {error && <p className="error">{error}</p>}

      <button 
        onClick={handleApplyCode}
        disabled={loading || !code.trim()}
      >
        {loading ? 'Applying...' : 'Apply Code'}
      </button>

      <button onClick={() => onSuccess(0)}>
        Skip
      </button>
    </div>
  );
}
```

---

## 🔍 Error Handling

### Possible Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid invite code format" | Code not 6 characters | Check format (e.g., AC242F) |
| "Invite code not found" | Code doesn't exist | Verify code with referrer |
| "Invite code is inactive" | Code was deactivated | Ask referrer for new code |
| "Invite code has expired" | Code older than 1 year | Ask referrer for new code |
| "User already has a referral" | User already applied a code | Can only use one code |

### Error Response Example

```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Invite code not found"
}
```

---

## ✅ Success Response

```json
{
  "success": true,
  "message": "Invite code applied successfully",
  "ticketsAwarded": 25
}
```

---

## 📊 Ticket Breakdown

| Event | Tickets | Total |
|-------|---------|-------|
| Sign up | +2 | 2 |
| Apply invite code | +25 | 27 |

---

## 🎯 Best Practices

1. **Validate code format before sending**
   ```javascript
   const isValidFormat = /^[A-Z0-9]{6}$/.test(code);
   ```

2. **Show loading state during request**
   ```javascript
   <button disabled={loading}>
     {loading ? 'Applying...' : 'Apply Code'}
   </button>
   ```

3. **Handle all error cases**
   ```javascript
   if (!result.success) {
     // Show user-friendly error message
     showError(result.message);
   }
   ```

4. **Make code input case-insensitive**
   ```javascript
   const normalizedCode = code.toUpperCase();
   ```

5. **Allow skipping the referral step**
   ```javascript
   <button onClick={() => continueToApp()}>
     Skip
   </button>
   ```

---

## 🔗 Related Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/invites/apply-code` | Apply invite code |
| GET | `/api/invites/validate/:code` | Check if code is valid (public) |
| POST | `/api/invites/generate-code` | Generate new invite code |
| GET | `/api/invites/my-code` | Get user's invite code |
| GET | `/api/invites/stats` | Get referral statistics |

---

## 📝 Testing Checklist

- [ ] User can sign up without invite code
- [ ] User can apply valid invite code after signup
- [ ] User gets 25 tickets when applying code
- [ ] Error shown for invalid code
- [ ] Error shown for expired code
- [ ] Error shown when user already has referral
- [ ] Code is case-insensitive
- [ ] Loading state shows during request
- [ ] Success message displays
- [ ] User can skip referral step

---

## 🚀 Deployment Checklist

- [ ] Backend built and deployed
- [ ] New endpoint tested
- [ ] Client code updated
- [ ] Error messages user-friendly
- [ ] Loading states implemented
- [ ] Success feedback provided
- [ ] Analytics tracking added (optional)

---

## 💡 Tips

- **Validate early**: Check code format before sending request
- **Show feedback**: Always show loading, success, or error states
- **Make it optional**: Users should be able to skip referral
- **Case handling**: Convert to uppercase for consistency
- **Error messages**: Show clear, actionable error messages
- **Analytics**: Track referral conversion rates

---

## 📞 Support

For API documentation, see: `INVITE_CODE_SEPARATE_ENDPOINT.md`

