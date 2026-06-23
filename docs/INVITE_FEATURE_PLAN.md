# 🎯 Invite Feature Implementation Plan

## 📋 Overview

Build a complete invite system with:
- ✅ Invite code generation (6-character alphanumeric)
- ✅ Invite link generation (https://vinty.app/invite/AC242F)
- ✅ Referral tracking (who invited whom)
- ✅ Mission integration (INVITE action)
- ✅ Badge integration (SOCIAL_REFERRALS category)
- ✅ Ticket rewards for successful referrals

---

## 🗄️ Database Schema Changes

### New Model: `InviteCode`

```prisma
model InviteCode {
  id              String   @id @default(uuid())
  code            String   @unique  // 6-char: AC242F
  userId          String   // Who created this code
  createdAt       DateTime @default(now())
  expiresAt       DateTime // 1 year from creation
  isActive        Boolean  @default(true)
  usageCount      Int      @default(0)  // How many times used
  maxUsages       Int      @default(-1) // -1 = unlimited
  
  user            User     @relation("InviteCodes", fields: [userId], references: [id])
  referrals       Referral[]
  
  @@index([code])
  @@index([userId])
  @@index([isActive])
}

model Referral {
  id              String   @id @default(uuid())
  inviteCodeId    String
  referrerId      String   // User who invited
  refereeId       String   // User who was invited
  status          String   @default("PENDING")  // PENDING, COMPLETED, EXPIRED
  completedAt     DateTime?
  createdAt       DateTime @default(now())
  
  inviteCode      InviteCode @relation(fields: [inviteCodeId], references: [id])
  referrer        User     @relation("Referrer", fields: [referrerId], references: [id])
  referee         User     @relation("Referee", fields: [refereeId], references: [id])
  
  @@unique([refereeId])  // Each user can only be referred once
  @@index([referrerId])
  @@index([refereeId])
  @@index([status])
}
```

### Update User Model

```prisma
model User {
  // ... existing fields ...
  
  // Invite system
  inviteCodes     InviteCode[]  @relation("InviteCodes")
  referralsGiven  Referral[]    @relation("Referrer")
  referralFrom    Referral?     @relation("Referee")
}
```

---

## 🔌 API Endpoints

### 1. Generate Invite Code
```
POST /api/invites/generate-code
Authorization: Bearer TOKEN
Response: { code: "AC242F", link: "https://vinty.app/invite/AC242F" }
```

### 2. Get User's Invite Code
```
GET /api/invites/my-code
Authorization: Bearer TOKEN
Response: { code: "AC242F", link: "...", usageCount: 5 }
```

### 3. Join with Invite Code
```
POST /api/invites/join
Body: { inviteCode: "AC242F" }
Response: { success: true, referrerUsername: "john_doe" }
```

### 4. Get Referral Stats
```
GET /api/invites/stats
Authorization: Bearer TOKEN
Response: {
  totalReferrals: 5,
  completedReferrals: 3,
  pendingReferrals: 2,
  ticketsEarned: 150
}
```

### 5. Get Referral List
```
GET /api/invites/referrals
Authorization: Bearer TOKEN
Response: [
  { username: "friend1", status: "COMPLETED", joinedAt: "2025-10-21" },
  { username: "friend2", status: "PENDING", invitedAt: "2025-10-20" }
]
```

---

## 🎯 Business Logic

### Invite Code Generation
- Generate 6-character alphanumeric code (A-Z, 0-9)
- Ensure uniqueness
- Set expiration to 1 year
- One code per user (or allow multiple?)

### Referral Flow
1. User A generates invite code
2. User A shares code/link with User B
3. User B signs up with code
4. System creates Referral record (PENDING)
5. User B completes signup → Referral marked COMPLETED
6. User A gets +50 tickets (configurable)
7. User A's totalReferrals incremented
8. Mission progress updated (INVITE action)
9. Badge progress updated (SOCIAL_REFERRALS)

### Rewards
- Referrer: +50 tickets (from settings)
- Referee: +10 tickets (signup bonus already given)
- Both trigger missions/badges

---

## 📁 Files to Create/Modify

### Create:
- `src/modules/invites/controller.ts` - Invite endpoints
- `src/modules/invites/routes.ts` - Invite routes
- `src/modules/invites/service.ts` - Business logic
- `src/utils/inviteCodeGenerator.ts` - Code generation utility
- `prisma/migrations/*_add_invite_system/` - Database migration

### Modify:
- `prisma/schema.prisma` - Add InviteCode & Referral models
- `src/modules/auth/controller.ts` - Handle referral on signup
- `src/utils/missionHooks.ts` - Add referral hooks
- `src/routes/index.ts` - Add invite routes

---

## 🔄 Integration Points

### 1. Authentication (Signup)
When user signs up with invite code:
```typescript
// In auth signup
const referral = await handleReferralSignup(inviteCode, newUser.id);
```

### 2. Mission System
```typescript
// When referral completes
await MissionsService.updateMissionProgress(referrerId, 'INVITE');
```

### 3. Badge System
```typescript
// When referral completes
await BadgeService.checkAndUpdateBadgeProgress(referrerId, 'SOCIAL_REFERRALS');
```

### 4. Ticket Rewards
```typescript
// When referral completes
await prisma.ticket.create({
  data: {
    userId: referrerId,
    source: 'REFERRAL'
  }
});
```

---

## 🧪 Testing Checklist

- [ ] Generate invite code
- [ ] Get invite code
- [ ] Sign up with valid code
- [ ] Sign up with invalid code
- [ ] Sign up with expired code
- [ ] Verify referral tracking
- [ ] Verify mission progress
- [ ] Verify badge progress
- [ ] Verify ticket rewards
- [ ] Test duplicate referrals (should fail)
- [ ] Test code expiration
- [ ] Test usage limits

---

## 📊 Configuration (Settings)

```
referralBonusTickets: 50  // Already exists
referralCodeExpiry: 365   // Days
referralCodeLength: 6     // Characters
```

---

## 🚀 Implementation Order

1. ✅ Create database models (InviteCode, Referral)
2. ✅ Create migration
3. ✅ Create invite service
4. ✅ Create invite controller
5. ✅ Create invite routes
6. ✅ Integrate with auth (signup)
7. ✅ Integrate with missions
8. ✅ Integrate with badges
9. ✅ Test all endpoints
10. ✅ Deploy

---

## 💡 Notes

- Invite codes are user-specific (each user has their own)
- Referral is one-time per referee (can't be referred twice)
- Missions already have INVITE action type
- Badges already have SOCIAL_REFERRALS category
- Settings already have referralBonusTickets

---

**Ready to implement!** 🚀

