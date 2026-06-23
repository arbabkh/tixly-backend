# 🎯 Invite Feature - Quick Reference

## 📍 File Locations

| File | Purpose |
|------|---------|
| `src/utils/inviteCodeGenerator.ts` | Code generation utilities |
| `src/modules/invites/service.ts` | Business logic |
| `src/modules/invites/controller.ts` | API endpoints |
| `src/modules/invites/routes.ts` | Route definitions |
| `prisma/schema.prisma` | Database schema (InviteCode, Referral) |
| `src/modules/auth/controller.ts` | Signup with invite code |
| `src/server.ts` | Route registration |

---

## 🔌 API Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/invites/generate-code` | ✅ | Generate invite code |
| GET | `/api/invites/my-code` | ✅ | Get user's code |
| GET | `/api/invites/stats` | ✅ | Get referral stats |
| GET | `/api/invites/referrals` | ✅ | Get referral list |
| GET | `/api/invites/validate/:code` | ❌ | Validate code |

---

## 💻 Code Examples

### Generate Code
```typescript
const result = await InviteService.generateInviteCode(userId);
// Returns: { code, link, createdAt, expiresAt, usageCount }
```

### Handle Referral Signup
```typescript
await InviteService.handleReferralSignup(inviteCode, refereeId);
// Creates referral, awards tickets, updates missions/badges
```

### Get Stats
```typescript
const stats = await InviteService.getReferralStats(userId);
// Returns: { totalReferrals, completedReferrals, pendingReferrals, ticketsEarned }
```

### Validate Code
```typescript
const isValid = inviteCodeGenerator.isValidInviteCodeFormat(code);
// Returns: boolean
```

---

## 📊 Database Tables

### InviteCode
```sql
SELECT * FROM "InviteCode" WHERE "userId" = 'USER_ID';
```

### Referral
```sql
SELECT * FROM "Referral" WHERE "referrerId" = 'USER_ID';
```

---

## 🔄 Integration Points

### Auth (Signup)
```typescript
// In register endpoint
if (inviteCode) {
  await InviteService.handleReferralSignup(inviteCode, user.id);
}
```

### Missions
```typescript
// Automatically called in InviteService
await MissionsService.updateMissionProgress(referrerId, 'INVITE');
```

### Badges
```typescript
// Automatically called in InviteService
await BadgeService.checkAndUpdateBadgeProgress(referrerId);
```

---

## 🎯 Referral Flow

```
User A generates code
    ↓
User B signs up with code
    ↓
Referral created (COMPLETED)
    ↓
User A gets +50 tickets
    ↓
totalReferrals incremented
    ↓
Mission progress updated
    ↓
Badge progress updated
```

---

## ⚙️ Configuration

### Environment Variables
```
REFERRAL_BONUS_TICKETS=50
FRONTEND_URL=https://vinty.app
```

### Database Settings
```
referralBonusTickets: 50
```

---

## 🧪 Testing

### Generate Code
```bash
curl -X POST http://localhost:3001/api/invites/generate-code \
  -H "Authorization: Bearer TOKEN"
```

### Sign Up with Code
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"pass","inviteCode":"AC242F"}'
```

### Get Stats
```bash
curl -X GET http://localhost:3001/api/invites/stats \
  -H "Authorization: Bearer TOKEN"
```

---

## 🚀 Deployment

```bash
# 1. Apply migration
npx prisma migrate deploy

# 2. Generate client
npx prisma generate

# 3. Build
npm run build

# 4. Restart
pm2 restart tixly-be
```

---

## 📝 Key Constants

| Constant | Value | Purpose |
|----------|-------|---------|
| Code Length | 6 | Invite code length |
| Code Format | A-Z, 0-9 | Alphanumeric |
| Expiration | 1 year | Code validity |
| Bonus Tickets | 50 | Referral reward |
| Max Usages | -1 | Unlimited uses |

---

## 🔍 Debugging

### Check Logs
```bash
pm2 logs tixly-be | grep -i invite
```

### Check Database
```bash
psql -U user -d tixly -c "SELECT * FROM \"InviteCode\" LIMIT 5;"
```

### Verify Migration
```bash
psql -U user -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('InviteCode', 'Referral');"
```

---

## 📚 Documentation

- `INVITE_FEATURE_IMPLEMENTATION.md` - Full details
- `INVITE_FEATURE_TESTING_GUIDE.md` - Testing procedures
- `INVITE_DEPLOYMENT_CHECKLIST.md` - Deployment steps
- `INVITE_FEATURE_SUMMARY.md` - Overview

---

## ✅ Checklist

- [ ] Code generated
- [ ] Build passes
- [ ] Migration applied
- [ ] Endpoints tested
- [ ] Referral created
- [ ] Tickets awarded
- [ ] Missions updated
- [ ] Badges updated
- [ ] Deployed

---

**Ready to use!** 🚀

