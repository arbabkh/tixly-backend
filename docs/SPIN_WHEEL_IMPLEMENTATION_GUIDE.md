# 🎡 Spin Wheel - Implementation Guide

## 📋 Step-by-Step Implementation

### **Step 1: Update Database Schema**

Add to `prisma/schema.prisma`:

```prisma
model SpinQuota {
  id              String   @id @default(uuid())
  userId          String
  date            DateTime // Today's date (YYYY-MM-DD)
  freeSpinUsed    Boolean  @default(false)
  extraSpins      Int      @default(0)  // 0-2 (max 3 total with free)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  user            User     @relation(fields: [userId], references: [id])
  
  @@unique([userId, date])
  @@index([userId, date])
}
```

Update enum:
```prisma
enum SpinRewardType {
  TICKET
  XP
  NOTHING
  GEMS
  EXTRA_SPIN  // NEW!
}
```

Add to User model:
```prisma
spinQuotas      SpinQuota[]
```

---

### **Step 2: Create Migration**

```bash
npx prisma migrate dev --name add_spin_quota
```

---

### **Step 3: Update Seed File**

Replace `prisma/seed_spin.ts`:

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedSpinRewards() {
  const rewards = [
    // 10% - Small jackpot feel
    { label: "🎫🎫🎫 +20 Tickets", rewardType: 'TICKET', amount: 20, weight: 10 },
    
    // 5% - Premium bundle
    { label: "💎💎💎 +30 Tickets", rewardType: 'TICKET', amount: 30, weight: 5 },
    
    // 5% - Self-balancing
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

  for (const reward of rewards) {
    await prisma.spinReward.upsert({
      where: { label: reward.label },
      update: {},
      create: reward,
    });
  }

  console.log('✅ Spin rewards seeded successfully!');
  await prisma.$disconnect();
}

seedSpinRewards().catch((err) => {
  console.error('❌ Failed to seed spin rewards:', err);
  prisma.$disconnect();
  process.exit(1);
});
```

Run:
```bash
npx ts-node prisma/seed_spin.ts
```

---

### **Step 4: Update Games Controller**

Add helper function:
```typescript
function getTodayDate(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

async function getOrCreateSpinQuota(userId: string) {
  const today = getTodayDate();
  return await prisma.spinQuota.upsert({
    where: { userId_date: { userId, date: today } },
    update: {},
    create: { userId, date: today, freeSpinUsed: false, extraSpins: 0 },
  });
}
```

Update `spinWheel` function:
```typescript
export const spinWheel = async (req, res) => {
  const userId = req.user.userId;
  
  try {
    // Get or create today's quota
    const quota = await getOrCreateSpinQuota(userId);
    
    // Check if user has spins available
    const spinsUsedToday = await prisma.spinHistory.count({
      where: {
        userId,
        createdAt: { gte: getTodayDate() },
      },
    });
    
    const maxSpins = 1 + quota.extraSpins; // 1 free + extra spins
    if (spinsUsedToday >= maxSpins) {
      return res.status(400).json({ 
        error: 'No spins available today',
        spinsUsedToday,
        maxSpins
      });
    }
    
    // Select reward
    const rewards = await prisma.spinReward.findMany();
    const selected = weightedRandom(rewards);
    
    // Record spin
    await prisma.spinHistory.create({
      data: { userId, rewardId: selected.id },
    });
    
    // Grant reward
    if (selected.rewardType === 'TICKET') {
      await prisma.ticket.createMany({
        data: Array(selected.amount).fill({ userId, source: 'SPIN_WHEEL' }),
      });
    } else if (selected.rewardType === 'XP') {
      await prisma.user.update({
        where: { id: userId },
        data: { xp: { increment: selected.amount } },
      });
    } else if (selected.rewardType === 'EXTRA_SPIN') {
      // Cap at 2 extra spins (3 total with free)
      await prisma.spinQuota.update({
        where: { userId_date: { userId, date: getTodayDate() } },
        data: { extraSpins: { increment: Math.min(selected.amount, 2) } },
      });
    } else if (selected.rewardType === 'GEMS') {
      await prisma.user.update({
        where: { id: userId },
        data: { balance: { increment: selected.amount } },
      });
      
      await prisma.jackpot.create({
        data: {
          userId,
          type: 'daily_spin',
          gemAmount: selected.amount,
          triggerType: 'spin_wheel',
          metadata: { rewardLabel: selected.label },
        },
      });
      
      console.log(`🎊 JACKPOT! User ${userId} won ${selected.amount} gems!`);
    }
    
    res.json({ 
      success: true, 
      reward: selected, 
      isJackpot: selected.rewardType === 'GEMS',
      spinsRemaining: maxSpins - spinsUsedToday - 1,
    });
    
  } catch (error) {
    console.error('Spin error:', error);
    res.status(500).json({ error: 'Failed to spin wheel' });
  }
};
```

---

### **Step 5: Add New Endpoints**

Add to `src/modules/games/controller.ts`:

```typescript
export const getSpinStatus = async (req, res) => {
  const userId = req.user.userId;
  
  try {
    const quota = await getOrCreateSpinQuota(userId);
    
    const spinsUsedToday = await prisma.spinHistory.count({
      where: {
        userId,
        createdAt: { gte: getTodayDate() },
      },
    });
    
    const maxSpins = 1 + quota.extraSpins;
    
    res.json({
      success: true,
      freeSpinAvailable: !quota.freeSpinUsed,
      extraSpinsRemaining: quota.extraSpins,
      spinsUsedToday,
      maxSpinsPerDay: maxSpins,
      spinsRemaining: Math.max(0, maxSpins - spinsUsedToday),
      nextResetTime: new Date(quota.date.getTime() + 24 * 60 * 60 * 1000),
    });
  } catch (error) {
    console.error('Error getting spin status:', error);
    res.status(500).json({ error: 'Failed to get spin status' });
  }
};

export const watchAdForExtraSpin = async (req, res) => {
  const userId = req.user.userId;
  
  try {
    const quota = await getOrCreateSpinQuota(userId);
    
    // Max 2 extra spins (3 total with free)
    if (quota.extraSpins >= 2) {
      return res.status(400).json({ 
        error: 'Already have maximum extra spins for today',
        extraSpinsRemaining: quota.extraSpins,
      });
    }
    
    // In real app, verify user watched ad
    // For now, just grant the spin
    
    const updated = await prisma.spinQuota.update({
      where: { userId_date: { userId, date: getTodayDate() } },
      data: { extraSpins: { increment: 1 } },
    });
    
    res.json({
      success: true,
      message: 'You earned +1 extra spin!',
      extraSpinsRemaining: updated.extraSpins,
    });
  } catch (error) {
    console.error('Error granting extra spin:', error);
    res.status(500).json({ error: 'Failed to grant extra spin' });
  }
};
```

---

### **Step 6: Update Routes**

Add to `src/modules/games/routes.ts`:

```typescript
router.get('/spin-status', authenticateUser, getSpinStatus);
router.post('/watch-ad-for-spin', authenticateUser, watchAdForExtraSpin);
```

---

## 🧪 Testing

```bash
# 1. Get spin status
curl -X GET http://localhost:3001/api/games/spin-status \
  -H "Authorization: Bearer <token>"

# 2. Spin wheel
curl -X POST http://localhost:3001/api/games/spin-wheel \
  -H "Authorization: Bearer <token>"

# 3. Watch ad for extra spin
curl -X POST http://localhost:3001/api/games/watch-ad-for-spin \
  -H "Authorization: Bearer <token>"

# 4. Spin again (should have extra spin)
curl -X POST http://localhost:3001/api/games/spin-wheel \
  -H "Authorization: Bearer <token>"
```

---

**Status**: 📋 Ready to implement

