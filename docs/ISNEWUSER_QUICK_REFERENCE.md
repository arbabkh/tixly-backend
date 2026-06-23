# 🚀 isNewUser - Quick Reference

## One-Liner
Use `isNewUser` flag from Google/Apple sign-in to route new users to invite code screen and existing users to home page.

---

## 📊 Response Structure

```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "isNewUser": true,  // ← NEW PROPERTY
  "user": { ... }
}
```

---

## 🎯 Client Routing

```javascript
if (response.isNewUser) {
  navigate('/invite-code');  // New user
} else {
  navigate('/home');         // Existing user
}
```

---

## 📋 Endpoints

| Endpoint | New User | Existing User |
|----------|----------|---------------|
| `/api/auth/google` | `isNewUser: true` | `isNewUser: false` |
| `/api/auth/apple` | `isNewUser: true` | `isNewUser: false` |

---

## 🔄 Flow

```
Sign In
  ↓
Check isNewUser
  ├─ true → /invite-code (show invite code screen)
  └─ false → /home (show home page)
```

---

## 💻 React Example

```jsx
const handleSignIn = async (token) => {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token })
  });

  const { accessToken, isNewUser } = await res.json();
  localStorage.setItem('accessToken', accessToken);

  navigate(isNewUser ? '/invite-code' : '/home');
};
```

---

## ✅ What Changed

**File:** `src/modules/auth/controller.ts`

### Google Sign-In
- Line 420: `const isNewUser = !user;`
- Line 464: Added `isNewUser` to response

### Apple Sign-In
- Line 509: `const isNewUser = !user;`
- Line 551: Added `isNewUser` to response

---

## 🧪 Test Cases

| Scenario | isNewUser | Route |
|----------|-----------|-------|
| New Google user | true | /invite-code |
| Existing Google user | false | /home |
| New Apple user | true | /invite-code |
| Existing Apple user | false | /home |

---

## 🚀 Deploy

```bash
npm run build
pm2 restart tixly-be
```

---

## 📚 Documentation

- `GOOGLE_APPLE_ISNEWUSER_FEATURE.md` - Full feature docs
- `CLIENT_ROUTING_GUIDE.md` - Client implementation
- `ISNEWUSER_IMPLEMENTATION_SUMMARY.md` - Complete summary

---

## ✨ Key Points

✅ Simple boolean flag
✅ Backward compatible
✅ No breaking changes
✅ Client-side routing
✅ Works for both Google and Apple

---

## 🎯 Implementation Checklist

- [ ] Backend deployed
- [ ] Client checks `isNewUser` flag
- [ ] Route to `/invite-code` if `isNewUser: true`
- [ ] Route to `/home` if `isNewUser: false`
- [ ] Test with new user
- [ ] Test with existing user
- [ ] Verify tokens stored
- [ ] Verify routing works

---

## 💡 Tips

✅ Always check `isNewUser` before routing
✅ Store tokens immediately
✅ Handle errors gracefully
✅ Test both scenarios
✅ Monitor for issues

---

## 📞 Need Help?

See the full documentation files for:
- Complete API reference
- React implementation examples
- Error handling
- Testing checklist

