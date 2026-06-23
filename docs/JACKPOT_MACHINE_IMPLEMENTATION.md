# 🎰 Jackpot Machine - Implementation Guide

## 📋 Step 1: Update Database Schema

Add to `prisma/schema.prisma`:

```prisma
model SpinResult {
  id          String   @id @default(uuid())
  userId      String
  column1     String   // 'play-icon', 'ticket', 'gem'
  column2     String
  column3     String
  rewardType  String   // 'TICKET', 'GEM', 'EXTRA_SPIN'
  rewardAmount Int
  isJackpot   Boolean  @default(false)
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
  
  @@index([userId, createdAt])
}

model SpinQuota {
  id              String   @id @default(uuid())
  userId          String
  date            DateTime
  freeSpinUsed    Boolean  @default(false)
  extraSpins      Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  user            User     @relation(fields: [userId], references: [id])
  spinResults     SpinResult[]
  
  @@unique([userId, date])
  @@index([userId, date])
}
```

Add to User model:
```prisma
spinResults     SpinResult[]
spinQuotas      SpinQuota[]
```

---

## 📋 Step 2: Create Migration

```bash
npx prisma migrate dev --name add_spin_result_and_quota
```

---

## 📋 Step 3: Update Games Controller

Replace `src/modules/games/controller.ts` with:

```typescript
import { PrismaClient } from '@prisma/client';
import { formatDistanceToNow } from 'date-fns';

const prisma = new PrismaClient();

// Helper: Get today's date at midnight
function getTodayDate(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

// Helper: Get or create today's spin quota
async function getOrCreateSpinQuota(userId: string) {
  const today = getTodayDate();
  return await prisma.spinQuota.upsert({
    where: { userId_date: { userId, date: today } },
    update: {},
    create: { userId, date: today, freeSpinUsed: false, extraSpins: 0 },
  });
}

// Helper: Determine reward based on combination
function getRewardForCombination(col1: string, col2: string, col3: string) {
  // Check for triples first
  if (col1 === col2 && col2 === col3) {
    if (col1 === 'play-icon') {
      return { type: 'EXTRA_SPIN', amount: 2, label: '🎬🎬🎬 +2 Extra Spins', isJackpot: false };
    }
    if (col1 === 'ticket') {
      return { type: 'TICKET', amount: 50, label: '🎫🎫🎫 JACKPOT! +50 Tickets', isJackpot: true };
    }
  }

  // Check for pairs
  const cols = [col1, col2, col3];
  const playIconCount = cols.filter(c => c === 'play-icon').length;
  const ticketCount = cols.filter(c => c === 'ticket').length;

  if (playIconCount === 2) {
    return { type: 'EXTRA_SPIN', amount: 1, label: '🎬🎬 +1 Extra Spin', isJackpot: false };
  }

  if (ticketCount === 2) {
    return { type: 'TICKET', amount: 20, label: '🎫🎫 +20 Tickets', isJackpot: false };
  }

  // Mixed combinations
  const hasPlayIcon = cols.includes('play-icon');
  const hasTicket = cols.includes('ticket');

  if (hasPlayIcon && hasTicket && ticketCount === 2) {
    return { type: 'TICKET', amount: 15, label: '🎫🎫🎬 +15 Tickets', isJackpot: false };
  }

  if (hasPlayIcon && hasTicket && playIconCount === 1) {
    return { type: 'TICKET', amount: 5, label: '🎬🎫 +5 Tickets', isJackpot: false };
  }

  // Default consolation
  return { type: 'TICKET', amount: 2, label: '🎲 +2 Tickets', isJackpot: false };
}

// Main endpoint: Process spin result
export const spinResult = async (req, res) => {
  const userId = req.user.userId;
  const { column1, column2, column3 } = req.body;

  try {
    // Validate input
    const validSymbols = ['play-icon', 'ticket', 'gem'];
    if (!validSymbols.includes(column1) || 
        !validSymbols.includes(column2) || 
        !validSymbols.includes(column3)) {
      return res.status(400).json({ error: 'Invalid combination' });
    }

    // Get or create today's quota
    const quota = await getOrCreateSpinQuota(userId);

    // Count spins used today
    const spinsUsedToday = await prisma.spinResult.count({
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
        maxSpins,
      });
    }

    // Get reward for this combination
    const reward = getRewardForCombination(column1, column2, column3);

    // Record spin result
    const spinResult = await prisma.spinResult.create({
      data: {
        userId,
        column1,
        column2,
        column3,
        rewardType: reward.type,
        rewardAmount: reward.amount,
        isJackpot: reward.isJackpot,
      },
    });

    // Award reward based on type
    if (reward.type === 'TICKET') {
      await prisma.ticket.createMany({
        data: Array(reward.amount).fill({ userId, source: 'SPIN_WHEEL' }),
      });

      // Record jackpot if it's a jackpot (triple tickets)
      if (reward.isJackpot) {
        console.log(`🎊 JACKPOT! User ${userId} won ${reward.amount} tickets from spin wheel!`);
      }
    } else if (reward.type === 'EXTRA_SPIN') {
      // Cap at 2 extra spins (3 total with free)
      const newExtraSpins = Math.min(quota.extraSpins + reward.amount, 2);
      await prisma.spinQuota.update({
        where: { userId_date: { userId, date: getTodayDate() } },
        data: { extraSpins: newExtraSpins },
      });
    }

    // Get updated user data
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const updatedQuota = await getOrCreateSpinQuota(userId);
    const updatedSpinsUsed = spinsUsedToday + 1;
    const updatedMaxSpins = 1 + updatedQuota.extraSpins;

    res.json({
      success: true,
      combination: { column1, column2, column3 },
      reward: {
        type: reward.type,
        amount: reward.amount,
        label: reward.label,
      },
      userBalance: {
        tickets: await prisma.ticket.count({ where: { userId, usedForRedemption: false } }),
        spinsRemaining: Math.max(0, updatedMaxSpins - updatedSpinsUsed),
      },
      isJackpot: reward.isJackpot,
      spinResultId: spinResult.id,
    });

  } catch (error) {
    console.error('Spin error:', error);
    res.status(500).json({ error: 'Failed to process spin' });
  }
};

// Get spin status
export const getSpinStatus = async (req, res) => {
  const userId = req.user.userId;

  try {
    const quota = await getOrCreateSpinQuota(userId);
    const spinsUsedToday = await prisma.spinResult.count({
      where: {
        userId,
        createdAt: { gte: getTodayDate() },
      },
    });

    const maxSpins = 1 + quota.extraSpins;

    res.json({
      success: true,
      freeSpinAvailable: true,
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

// Get spin history
export const getSpinHistory = async (req, res) => {
  const userId = req.user.userId;
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  try {
    const results = await prisma.spinResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    });

    const total = await prisma.spinResult.count({ where: { userId } });

    res.json({
      success: true,
      results,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching spin history:', error);
    res.status(500).json({ error: 'Failed to fetch spin history' });
  }
};
```

---

## 📋 Step 4: Update Routes

Update `src/modules/games/routes.ts`:

```typescript
import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { 
  spinResult, 
  getSpinStatus, 
  getSpinHistory,
  triggerJackpot, 
  getJackpotHistory, 
  getRecentJackpots 
} from './controller';

const router = express.Router();

// New spin machine endpoints
router.post('/spin-result', authenticateUser, spinResult);
router.get('/spin-status', authenticateUser, getSpinStatus);
router.get('/spin-history', authenticateUser, getSpinHistory);

// Existing jackpot endpoints
router.post('/trigger-jackpot', authenticateUser, triggerJackpot);
router.get('/jackpot-history', authenticateUser, getJackpotHistory);
router.get('/recent-jackpots', getRecentJackpots);

export default router;
```

---

## 🧪 Testing

```bash
# 1. Check spin status
curl -X GET http://localhost:3001/api/games/spin-status \
  -H "Authorization: Bearer <token>"

# 2. Send spin result
curl -X POST http://localhost:3001/api/games/spin-result \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "column1": "ticket",
    "column2": "gem",
    "column3": "play-icon"
  }'

# 3. Check history
curl -X GET http://localhost:3001/api/games/spin-history \
  -H "Authorization: Bearer <token>"
```

---

**Status**: ✅ Ready to implement

