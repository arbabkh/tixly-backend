import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const WITHDRAWAL_THRESHOLD = 100;

export const requestWithdrawal = async (req, res) => {
  const userId = req.user.userId;

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || user.balance < WITHDRAWAL_THRESHOLD) {
      return res.status(400).json({ error: 'Minimum balance not met for withdrawal' });
    }

    const existing = await prisma.withdrawalRequest.findFirst({
      where: {
        userId,
        status: 'PENDING'
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'You already have a pending withdrawal request' });
    }

    const withdrawal = await prisma.withdrawalRequest.create({
      data: {
        userId,
        amount: user.balance,
      },
    });

    await prisma.user.update({
      where: { id: userId },
      data: { balance: 0 },
    });

    res.status(201).json({ message: 'Withdrawal request created', withdrawal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to request withdrawal' });
  }
};

export const getWithdrawals = async (req, res) => {
  const userId = req.user.userId;

  try {
    const history = await prisma.withdrawalRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch withdrawals' });
  }
};