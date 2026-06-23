# 🎡 Spin Wheel System - Current State & Analysis

## ✅ What Already Exists

### **1. Spin Wheel Endpoint**
```
POST /api/games/spin-wheel
```

**Current Behavior**:
- ✅ Users can spin once per day (checked by `createdAt >= today`)
- ✅ Weighted random selection from SpinReward table
- ✅ Rewards: TICKET, XP, NOTHING, GEMS
- ✅ Jackpot tracking (GEMS type)
- ✅ Audit logging

**Current Rewards** (from seed_spin.ts):
```
1. "3 Tickets" - 40% weight
2. "3 XP" - 30% weight
3. "10 Tickets" - 15% weight
4. "30 XP" - 4% weight
5. "X" (Nothing) - 5% weight
6. "Jackpot 20 Tickets" - 3% weight
7. "Jackpot 30 Tickets" - 2% weight
8. "Jackpot 50 Tickets" - 1% weight
9. "💎 Gem Jackpot 100" - 1% weight
10. "💎 Mega Gem Jackpot 250" - 0.5% weight
11. "💎 SUPER Gem Jackpot 500" - 0.2% weight
```

### **2. Database Tables**
```
SpinReward:
- id, label, rewardType, amount, weight, createdAt

SpinHistory:
- id, userId, rewardId, createdAt

Jackpot:
- id, userId, type, gemAmount, triggerType, metadata, createdAt
```

### **3. Related Endpoints**
- `GET /api/games/jackpot-history` - User's jackpot history
- `GET /api/games/recent-jackpots` - Recent winners feed
- `POST /api/games/trigger-jackpot` - Admin manual jackpot

---

## ❌ What's Missing (Based on Your Requirements)

### **Issue #1: Extra Spins Not Implemented**
**Your Requirement**:
- 1 Free Spin per day (resets every 24 hours) ✅ Already works
- Watch an Ad → Get +1 extra spin (max 3/day) ❌ **NOT IMPLEMENTED**

**Current Problem**:
- No tracking of extra spins
- No ad-watching integration for extra spins
- No max 3/day limit

### **Issue #2: Reward Structure Doesn't Match Your Image**
**Your Image Shows**:
```
Symbol Combo | Probability | Reward | Notes
🎫🎫🎫      | 10%         | +20 tickets | Small jackpot feel
💎💎💎      | 5%          | +30 tickets | "Gem" = premium
🎬🎬🎬      | 5%          | +2 extra spins | Self-balancing
🎫💎🎫/mix  | 20%         | +10 tickets | Common reward
💎🎫💎/mix  | 30%         | +5 tickets | Frequent reward
🎬 + any mix| 20%         | +1 extra spin | Keeps users longer
No match    | 10%         | +2 tickets | No "loss" feeling
```

**Current Rewards**:
- ❌ No "extra spins" rewards (except GEMS which are different)
- ❌ No symbol-based visual representation
- ❌ Probabilities don't match your image
- ❌ No "self-balancing" mechanism

---

## 🔧 What Needs to Be Built

### **1. Extra Spins System**
```typescript
// New table needed: SpinSession or SpinQuota
model SpinQuota {
  id              String   @id @default(uuid())
  userId          String
  date            DateTime // Today's date
  freeSpinsUsed   Int      @default(0)  // 0 or 1
  extraSpins      Int      @default(0)  // 0-2 (max 3 total)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  user            User     @relation(fields: [userId], references: [id])
  
  @@unique([userId, date])
}
```

### **2. New Endpoint: Get Spin Status**
```
GET /api/games/spin-status
Returns:
{
  "freeSpinAvailable": true,
  "extraSpinsRemaining": 2,
  "totalSpinsToday": 1,
  "maxSpinsPerDay": 3,
  "nextFreeSpinReset": "2025-10-22T00:00:00Z"
}
```

### **3. New Endpoint: Watch Ad for Extra Spin**
```
POST /api/games/watch-ad-for-spin
Returns:
{
  "success": true,
  "extraSpinsRemaining": 2,
  "message": "You earned +1 extra spin!"
}
```

### **4. Updated Spin Wheel Endpoint**
```
POST /api/games/spin-wheel
- Check if user has spins available (free or extra)
- Deduct from appropriate quota
- Return reward
```

### **5. New Reward Types**
```typescript
enum SpinRewardType {
  TICKET
  XP
  NOTHING
  GEMS
  EXTRA_SPIN  // NEW!
}
```

---

## 📊 Proposed Reward Table (Based on Your Image)

```typescript
const rewards = [
  // 10% - Small jackpot feel
  { label: "🎫🎫🎫 +20 Tickets", rewardType: 'TICKET', amount: 20, weight: 10 },
  
  // 5% - Premium bundle
  { label: "💎💎💎 +30 Tickets", rewardType: 'TICKET', amount: 30, weight: 5 },
  
  // 5% - Self-balancing (user watches 2 more ads)
  { label: "🎬🎬🎬 +2 Extra Spins", rewardType: 'EXTRA_SPIN', amount: 2, weight: 5 },
  
  // 20% - Common reward
  { label: "🎫💎🎫 +10 Tickets", rewardType: 'TICKET', amount: 10, weight: 20 },
  
  // 30% - Frequent reward
  { label: "💎🎫💎 +5 Tickets", rewardType: 'TICKET', amount: 5, weight: 30 },
  
  // 20% - Keeps users longer
  { label: "🎬 + Mix +1 Extra Spin", rewardType: 'EXTRA_SPIN', amount: 1, weight: 20 },
  
  // 10% - No "loss" feeling
  { label: "No Match +2 Tickets", rewardType: 'TICKET', amount: 2, weight: 10 },
];
```

---

## 🎯 Implementation Plan

### **Phase 1: Database**
- [ ] Create SpinQuota table
- [ ] Add EXTRA_SPIN to SpinRewardType enum
- [ ] Run migration

### **Phase 2: API Endpoints**
- [ ] Create `GET /api/games/spin-status`
- [ ] Create `POST /api/games/watch-ad-for-spin`
- [ ] Update `POST /api/games/spin-wheel` to use SpinQuota

### **Phase 3: Rewards**
- [ ] Update seed_spin.ts with new reward structure
- [ ] Add EXTRA_SPIN handling in spinWheel controller

### **Phase 4: Testing**
- [ ] Test 1 free spin per day
- [ ] Test max 3 spins per day
- [ ] Test extra spin from ad watching
- [ ] Test reward distribution

---

**Status**: 🔴 Extra spins system NOT implemented yet

