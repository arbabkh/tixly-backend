# 🚀 Quick Reference - Invite Code (Option 2)

## 📌 One-Liner
Users sign up, then apply invite codes separately using `POST /api/invites/apply-code`

---

## 🔗 New Endpoint

```
POST /api/invites/apply-code
Authorization: Bearer {token}
Content-Type: application/json

{
  "inviteCode": "AC242F"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Invite code applied successfully",
  "ticketsAwarded": 25
}
```

---

## 🎯 User Flow

```
1. Sign up → Get 2 tickets
2. Apply code → Get 25 tickets
3. Total → 27 tickets
```

---

## 📊 Rewards

| User | Tickets | When |
|------|---------|------|
| New User | +2 | Signup |
| New User | +25 | Apply code |
| Referrer | +25 | Code applied |

---

## 📁 Files Changed

| File | Change |
|------|--------|
| `src/modules/invites/controller.ts` | Added `applyInviteCode()` |
| `src/modules/invites/routes.ts` | Added route |
| `src/modules/auth/controller.ts` | Removed invite code handling |

---

## ✅ Status

- ✅ Code complete
- ✅ No errors
- ✅ Documented
- ✅ Ready to deploy

---

## 🚀 Deploy

```bash
npm run build
pm2 restart tixly-be
```

---

## 📚 Documentation

| File | Purpose |
|------|---------|
| `INVITE_CODE_SEPARATE_ENDPOINT.md` | Full API docs |
| `INVITE_CODE_CLIENT_GUIDE.md` | Client examples |
| `INVITE_CODE_API_REFERENCE.md` | API reference |
| `OPTION2_IMPLEMENTATION_COMPLETE.md` | Completion summary |

---

## 🧪 Quick Test

```bash
# 1. Sign up
curl -X POST https://be.coraffle.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# 2. Apply code (use token from step 1)
curl -X POST https://be.coraffle.com/api/invites/apply-code \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"inviteCode":"AC242F"}'
```

---

## ⚠️ Error Codes

| Error | Status | Cause |
|-------|--------|-------|
| "Unauthorized" | 401 | No token |
| "Invite code is required" | 400 | Missing code |
| "Invite code not found" | 400 | Invalid code |
| "User already has a referral" | 400 | Already used code |
| "Invite code has expired" | 400 | Code too old |

---

## 💡 Key Points

✅ Separate endpoint (not in signup)
✅ Optional (users can skip)
✅ Flexible (apply anytime)
✅ Simple (single responsibility)
✅ Documented (complete guides)

---

## 📞 Need Help?

See the full documentation files for:
- Complete API reference
- Client implementation examples
- Error handling
- Best practices
- Testing checklist

