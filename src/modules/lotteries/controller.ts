import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { differenceInMinutes } from 'date-fns';
import { MissionHooks } from '../../utils/missionHooks';

const prisma = new PrismaClient();
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'secret';

function requiredXP(level) {
  return 10 * level * level;
}

function calculateLevelAndProgress(xp) {
  let level = 1;
  let totalXPForPrev = 0;

  while (xp >= totalXPForPrev + requiredXP(level)) {
      totalXPForPrev += requiredXP(level);
      level++;
  }

  const xpIntoLevel = xp - totalXPForPrev;
  const xpForCurrentLevel = requiredXP(level);
  const progress = xpIntoLevel / xpForCurrentLevel;

  return { level, progress };
}

export const getAvailableLotteries = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Fetch user (optional logic for level or other future conditions)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    // Fetch both SCHEDULED and COMPLETED lotteries
    const draws = await prisma.lotteryInstance.findMany({
      where: {
        status: { in: ['SCHEDULED', 'COMPLETED'] },
      },
      include: {
        room: true,
        entries: {
          where: { userId },
        },
        winners: {
          where: { userId },
        },
      },
      orderBy: { drawTime: 'asc' },
    });

    const formatted = draws.map((instance) => {
      const room = instance.room;
      const userEntered = instance.entries.length > 0;
      const userWon = instance.winners.length > 0;

      return {
        id: instance.id,
        roomName: room.name,
        source: 'AD_WATCH',
        payout: room.payoutAmount,
        ticketsRequired: room.minTickets,
        drawTime: instance.drawTime,
        backgroundImage: room.iconUrl,
        themeColor: room.themeColor,
        status: instance.status, // 'SCHEDULED' or 'COMPLETED'
        isLocked: room.maxParticipants
          ? instance.entries.length >= room.maxParticipants
          : false,
        userEntered,
        userWon,
      };
    });

    res.json(formatted);
  } catch (err) {
    console.error('Failed to fetch lotteries:', err);
    res.status(500).json({ error: 'Failed to fetch lotteries' });
  }
};

export const enterLottery = async (req, res) => {
  const userId = req.user.userId;
  const { id: instanceId } = req.params;

  console.log(`📥 Entry attempt: user=${userId} instance=${instanceId}`);

  try {
    const instance = await prisma.lotteryInstance.findUnique({
      where: { id: instanceId },
      include: { room: true },
    });

    if (!instance || instance.status !== 'SCHEDULED') {
      console.warn(`❌ Invalid or closed instance: ${instanceId}`);
      return res.status(400).json({ error: 'Invalid or closed lottery instance' });
    }

    const requiredTickets = instance.room.minTickets || 1;

    // Check cooldown
    const lastEntry = await prisma.lotteryEntry.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        instance: { include: { room: true } },
      },
    });

    if (lastEntry && lastEntry.instance.room.id === instance.room.id && instance.room.joinCooldown) {
      const minutesAgo = differenceInMinutes(new Date(), lastEntry.createdAt);
      if (minutesAgo < instance.room.joinCooldown) {
        const waitTime = instance.room.joinCooldown - minutesAgo;
        console.warn(`⏳ Cooldown active. Wait ${waitTime} minute(s)`);
        return res.status(400).json({
          error: `You must wait ${waitTime} more minute(s) to enter another ${instance.room.name} draw.`,
        });
      }
    }

    // Find enough tickets
    const availableTickets = await prisma.ticket.findMany({
      where: {
        userId,
        usedForRedemption: false,
        source: 'AD_WATCH',
      },
      take: requiredTickets,
    });

    console.log(`🎟 Found ${availableTickets.length} tickets / Need ${requiredTickets}`);

    if (availableTickets.length < requiredTickets) {
      return res.status(400).json({ error: `You need ${requiredTickets} tickets to enter this draw.` });
    }

    const [primaryTicket] = availableTickets;

    // Create entry
    await prisma.lotteryEntry.create({
      data: {
        userId,
        instanceId,
        ticketId: primaryTicket.id,
      },
    });

    // Mark all tickets as used
    const ticketIds = availableTickets.map(t => t.id);
    await prisma.ticket.updateMany({
      where: { id: { in: ticketIds } },
      data: { usedForRedemption: true },
    });

    // Add XP reward
    const xpPerTicket = 5;
    const gainedXP = xpPerTicket * requiredTickets;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: gainedXP },
      },
    });

    // Update mission progress for room joining
    await MissionHooks.onRoomJoined(userId, instance.room.type);

    console.log(`✅ User ${userId} entered draw. Used ${requiredTickets} tickets. +${gainedXP} XP.`);

    res.json({
      message: `Successfully entered the lottery using ${requiredTickets} tickets`,
      xpGained: gainedXP,
      currentXP: updatedUser.xp,
    });

  } catch (err) {
    console.error('🔥 Entry failed:', err);
    res.status(500).json({ error: 'Failed to enter lottery instance' });
  }
};

export const getRecentWinners = async (req, res) => {
    try {
      const recent = await prisma.lotteryWinner.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          user: {
            select: { username: true }
          },
          instance: {
            include: { room: true }
          }
        }
      });
  
      const data = recent.map(w => ({
        username: w.user.username,
        prize: w.prize,
        room: w.instance.room.name,
        drawTime: w.instance.drawTime,
      }));
  
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch winners' });
    }
}

export const getLotteryParticipants = async (req, res) => {
  const { id } = req.params; // instanceId

  try {
    const instance = await prisma.lotteryInstance.findUnique({
      where: { id },
      include: {
        room: true,
        entries: {
          include: {
            user: true
          }
        },
        winners: {
          include: {
            user: true
          }
        }
      }
    });

    if (!instance) {
      return res.status(404).json({ error: 'Lottery instance not found' });
    }

    const winners = instance.winners.map((winner) => ({
      userId: winner.user.id,
      username: winner.user.username,
      avatarUrl: winner.user.avatarUrl,
      level: calculateLevelAndProgress(winner.user.xp).level,
      profit: winner.prize
    }));

    const participants = instance.entries.map((entry) => {
      const user = entry.user;
      return {
        userId: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        level: calculateLevelAndProgress(user.xp).level
      };
    });

    res.json({
      winners,
      participants
    });

  } catch (err) {
    console.error("❌ Error fetching lottery participants:", err);
    res.status(500).json({ error: "Server error" });
  }
}