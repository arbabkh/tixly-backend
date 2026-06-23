import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { differenceInMinutes } from 'date-fns';
import { generateFunUsername } from '../../utils/usernameUtils';
import auditLogService from '../../services/auditLogService';
import { prisma } from '../../lib/prisma';

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'secret';

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

const parsePageAndLimit = (query: any) => {
  const pageRaw = Number.parseInt(query.page as string, 10);
  const limitRaw = Number.parseInt(query.limit as string, 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const limitUnclamped = Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : DEFAULT_PAGE_SIZE;
  const limit = Math.min(limitUnclamped, MAX_PAGE_SIZE);
  return { page, limit, skip: (page - 1) * limit };
};

const logEndpointTiming = (endpoint: string, startedAt: number, rowCount?: number) => {
  const durationMs = Date.now() - startedAt;
  if (durationMs >= 1000) {
    console.warn(`[admin][slow][critical] ${endpoint} took ${durationMs}ms`, { rowCount });
  } else if (durationMs >= 300) {
    console.warn(`[admin][slow] ${endpoint} took ${durationMs}ms`, { rowCount });
  }
};

export const loginAdmin = async (req, res) => {
  const { email, password } = req.body;
  const admin = await prisma.adminUser.findUnique({ where: { email } });

  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ adminId: admin.id, isAdmin: true }, ACCESS_TOKEN_SECRET, { expiresIn: '1d' });
  res.json({ token });
};

export const getAllWithdrawals = async (req, res) => {
  try {
    const withdrawals = await prisma.withdrawalRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
    res.json(withdrawals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch withdrawals' });
  }
};

export const approveWithdrawal = async (req, res) => {
  const { id } = req.params;
  try {
    const updated = await prisma.withdrawalRequest.update({
      where: { id },
      data: { status: 'APPROVED', processedAt: new Date() },
    });
    res.json({ message: 'Withdrawal approved', updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to approve withdrawal' });
  }
};

export const getDashboardStats = async (req, res) => {
  const startedAt = Date.now();
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      activeUsers,
      totalTickets,
      totalGiftCards,
      availableGiftCards,
      redeemedGiftCards,
      newUsersToday
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isBanned: false } }),
      prisma.ticket.count(),
      prisma.giftCard.count(),
      prisma.giftCard.count({ where: { isUsed: false } }),
      prisma.redeemedGiftCard.count(),
      prisma.user.count({ where: { createdAt: { gte: today } } })
    ]);

    const valueRows = await prisma.$queryRaw<Array<{ total_value: number | null }>>(Prisma.sql`
      SELECT COALESCE(SUM(p.value), 0)::float AS total_value
      FROM "RedeemedGiftCard" rg
      LEFT JOIN "GiftCard" gc ON rg."giftCardId" = gc.id
      LEFT JOIN "Package" p ON gc."packageId" = p.id
    `);
    const totalValueRedeemed = valueRows[0]?.total_value ?? 0;

    res.json({
      totalUsers,
      activeUsers,
      totalTickets,
      totalGiftCards,
      availableGiftCards,
      redeemedGiftCards,
      totalValueRedeemed,
      newUsersToday
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  } finally {
    logEndpointTiming('GET /api/admin/stats', startedAt);
  }
};

export const getAllUsers = async (req, res) => {
  const startedAt = Date.now();
  try {
    const {
      email,
      username,
      createdFrom,
      createdTo,
      lastLoginFrom,
      lastLoginTo,
      minTickets,
      maxTickets,
      isBanned,
      isVerified,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page,
      limit
    } = req.query;

    const { page: pageNumber, limit: pageSize, skip } = parsePageAndLimit({ page, limit });
    const orderDirection = String(sortOrder).toLowerCase() === 'asc'
      ? Prisma.sql`ASC`
      : Prisma.sql`DESC`;

    const userFilters: Prisma.Sql[] = [];
    const createdFromDate = typeof createdFrom === 'string' ? new Date(createdFrom) : null;
    const createdToDate = typeof createdTo === 'string' ? new Date(createdTo) : null;
    const lastLoginFromDate = typeof lastLoginFrom === 'string' ? new Date(lastLoginFrom) : null;
    const lastLoginToDate = typeof lastLoginTo === 'string' ? new Date(lastLoginTo) : null;

    if (createdFromDate && !Number.isNaN(createdFromDate.getTime())) {
      userFilters.push(Prisma.sql`u."createdAt" >= ${createdFromDate}`);
    }
    if (createdToDate && !Number.isNaN(createdToDate.getTime())) {
      userFilters.push(Prisma.sql`u."createdAt" <= ${createdToDate}`);
    }
    if (lastLoginFromDate && !Number.isNaN(lastLoginFromDate.getTime())) {
      userFilters.push(Prisma.sql`u."lastLoginAt" >= ${lastLoginFromDate}`);
    }
    if (lastLoginToDate && !Number.isNaN(lastLoginToDate.getTime())) {
      userFilters.push(Prisma.sql`u."lastLoginAt" <= ${lastLoginToDate}`);
    }
    if (isBanned !== undefined) {
      userFilters.push(Prisma.sql`u."isBanned" = ${isBanned === 'true'}`);
    }
    if (isVerified !== undefined) {
      userFilters.push(Prisma.sql`u."isVerified" = ${isVerified === 'true'}`);
    }

    const emailTerm = typeof email === 'string' ? email.trim() : '';
    const usernameTerm = typeof username === 'string' ? username.trim() : '';
    if (emailTerm && usernameTerm) {
      userFilters.push(Prisma.sql`(u.email ILIKE ${`%${emailTerm}%`} OR u.username ILIKE ${`%${usernameTerm}%`})`);
    } else if (emailTerm) {
      userFilters.push(Prisma.sql`u.email ILIKE ${`%${emailTerm}%`}`);
    } else if (usernameTerm) {
      userFilters.push(Prisma.sql`u.username ILIKE ${`%${usernameTerm}%`}`);
    }

    const minTicketsValue = minTickets !== undefined ? Number.parseInt(minTickets as string, 10) : NaN;
    const maxTicketsValue = maxTickets !== undefined ? Number.parseInt(maxTickets as string, 10) : NaN;
    const enrichedFilters: Prisma.Sql[] = [];
    if (Number.isFinite(minTicketsValue)) {
      enrichedFilters.push(Prisma.sql`"totalTickets" >= ${minTicketsValue}`);
    }
    if (Number.isFinite(maxTicketsValue)) {
      enrichedFilters.push(Prisma.sql`"totalTickets" <= ${maxTicketsValue}`);
    }

    let sortExpression = Prisma.sql`"createdAt"`;
    if (sortBy === 'lastLogin') sortExpression = Prisma.sql`"lastLoginAt"`;
    if (sortBy === 'xp') sortExpression = Prisma.sql`xp`;
    if (sortBy === 'tickets') sortExpression = Prisma.sql`"totalTickets"`;
    if (sortBy === 'ads') sortExpression = Prisma.sql`"totalAdsWatched"`;

    const userWhereSql = userFilters.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(userFilters, ' AND ')}`
      : Prisma.empty;
    const enrichedWhereSql = enrichedFilters.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(enrichedFilters, ' AND ')}`
      : Prisma.empty;

    const baseCte = Prisma.sql`
      WITH user_enriched AS (
        SELECT
          u.id,
          u.email,
          u.username,
          u.balance,
          u."isBanned",
          u."isVerified",
          u."createdAt",
          u."lastLoginAt",
          u."currentStreak",
          u.xp,
          u."avatarUrl",
          COALESCE(ticket_counts.available_tickets, 0)::int AS "totalTickets",
          COALESCE(ad_counts.ads_watched, 0)::int AS "totalAdsWatched"
        FROM "User" u
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS available_tickets
          FROM "Ticket" t
          WHERE t."userId" = u.id AND t."usedForRedemption" = false
        ) ticket_counts ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS ads_watched
          FROM "AdView" av
          WHERE av."userId" = u.id
        ) ad_counts ON true
        ${userWhereSql}
      )
    `;

    const [users, countRows] = await Promise.all([
      prisma.$queryRaw<Array<any>>(Prisma.sql`
        ${baseCte}
        SELECT
          id,
          email,
          username,
          balance,
          "isBanned",
          "isVerified",
          "createdAt",
          "lastLoginAt",
          "currentStreak",
          xp,
          "avatarUrl",
          "totalTickets",
          "totalTickets" as "totalTicketsEarned",
          "totalAdsWatched"
        FROM user_enriched
        ${enrichedWhereSql}
        ORDER BY ${sortExpression} ${orderDirection}, id DESC
        OFFSET ${skip}
        LIMIT ${pageSize}
      `),
      prisma.$queryRaw<Array<{ total: bigint; active: bigint; banned: bigint }>>(Prisma.sql`
        ${baseCte}
        SELECT
          COUNT(*)::bigint as total,
          COUNT(*) FILTER (WHERE "isBanned" = false)::bigint as active,
          COUNT(*) FILTER (WHERE "isBanned" = true)::bigint as banned
        FROM user_enriched
        ${enrichedWhereSql}
      `)
    ]);

    const totalUsers = Number(countRows[0]?.total ?? 0);
    const activeUsersCount = Number(countRows[0]?.active ?? 0);
    const bannedUsersCount = Number(countRows[0]?.banned ?? 0);
    const totalPages = Math.ceil(totalUsers / pageSize);
    const response = {
      data: users,
      pagination: {
        total: totalUsers,
        page: pageNumber,
        pageSize,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1
      },
      stats: {
        total: totalUsers,
        active: activeUsersCount,
        banned: bannedUsersCount
      }
    };

    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  } finally {
    logEndpointTiming('GET /api/admin/users', startedAt);
  }
};

export const toggleBanUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: { isBanned: !user.isBanned },
    });
    
    // 📊 Audit log
    await auditLogService.log({
      adminEmail: req.user?.email || 'unknown',
      action: updated.isBanned ? 'USER_BAN' : 'USER_UNBAN',
      entity: 'User',
      entityId: id,
      details: { email: user.email, username: user.username },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update user ban status' });
  }
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    await prisma.user.delete({ where: { id } });
    
    // 📊 Audit log
    await auditLogService.log({
      adminEmail: req.user?.email || 'unknown',
      action: 'USER_DELETE',
      entity: 'User',
      entityId: id,
      details: { email: user.email, username: user.username },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

export const createUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'User already exists' });
    }
    const hashed = await require('bcryptjs').hash(password, 10);

     var username = '';
      let unique = false;
      while (!unique) {
        username = generateFunUsername(); // e.g. 'SparkTiger42'
        const check = await prisma.user.findUnique({ where: { username } });
        if (!check) unique = true;
      }

    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashed,
        username
      },
    });
    res.status(201).json(newUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
};

// 🔄 BULK ACTIONS: Ban multiple users at once
export const bulkBanUsers = async (req, res) => {
  const { userIds, isBanned } = req.body;
  
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'userIds array is required' });
  }
  
  if (typeof isBanned !== 'boolean') {
    return res.status(400).json({ error: 'isBanned boolean is required' });
  }
  
  try {
    const result = await prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { isBanned }
    });
    
    console.log(`🔄 Bulk ${isBanned ? 'banned' : 'unbanned'} ${result.count} users`);
    
    // 📊 Audit log
    await auditLogService.log({
      adminEmail: req.user?.email || 'unknown',
      action: 'BULK_USER_BAN',
      entity: 'User',
      details: { userIds, isBanned, count: result.count },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({ 
      message: `Successfully ${isBanned ? 'banned' : 'unbanned'} ${result.count} user(s)`,
      count: result.count 
    });
  } catch (err) {
    console.error('Bulk ban error:', err);
    res.status(500).json({ error: 'Failed to bulk ban/unban users' });
  }
};

// 🗑️ BULK ACTIONS: Delete multiple users at once
export const bulkDeleteUsers = async (req, res) => {
  const { userIds } = req.body;
  
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'userIds array is required' });
  }
  
  try {
    // Delete all related data first (cascade might not be set up)
    await prisma.$transaction([
      // Delete user tickets
      prisma.ticket.deleteMany({ where: { userId: { in: userIds } } }),
      // Delete user missions
      prisma.userMissionProgress.deleteMany({ where: { userId: { in: userIds } } }),
      // Delete user badges
      prisma.userBadge.deleteMany({ where: { userId: { in: userIds } } }),
      // Delete ad views
      prisma.adView.deleteMany({ where: { userId: { in: userIds } } }),
      // Delete spin history
      prisma.spinHistory.deleteMany({ where: { userId: { in: userIds } } }),
      // Delete lottery entries
      prisma.lotteryEntry.deleteMany({ where: { userId: { in: userIds } } }),
      // Finally delete users
      prisma.user.deleteMany({ where: { id: { in: userIds } } })
    ]);
    
    console.log(`🗑️ Bulk deleted ${userIds.length} users and their data`);
    
    // 📊 Audit log
    await auditLogService.log({
      adminEmail: req.user?.email || 'unknown',
      action: 'BULK_USER_DELETE',
      entity: 'User',
      details: { userIds, count: userIds.length },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({ 
      message: `Successfully deleted ${userIds.length} user(s) and their associated data`,
      count: userIds.length 
    });
  } catch (err) {
    console.error('Bulk delete error:', err);
    res.status(500).json({ error: 'Failed to bulk delete users' });
  }
};

export const getUserBadgeProgress = async (req, res) => {
  const { userId } = req.params;

  try {
    // Get user's current ad watching mission progress
    const currentAdMission = await prisma.userMissionProgress.findFirst({
      where: {
        userId,
        mission: {
          action: 'WATCH_ADS',
          type: 'CONTINUOUS',
          isActive: true
        }
      },
      include: {
        mission: true
      },
      orderBy: {
        mission: {
          sequenceOrder: 'asc'
        }
      }
    });

    if (!currentAdMission) {
      return res.json({
        hasActiveMission: false,
        message: 'No active ad watching mission found'
      });
    }

    const mission = currentAdMission.mission;
    const adsRemaining = mission.target - currentAdMission.progress;
    const progressPercentage = (currentAdMission.progress / mission.target) * 100;

    // Get next mission in sequence if current is completed
    let nextMission = null;
    if (currentAdMission.completed) {
      nextMission = await prisma.mission.findFirst({
        where: {
          action: 'WATCH_ADS',
          type: 'CONTINUOUS',
          isActive: true,
          sequenceOrder: mission.sequenceOrder + 1
        }
      });
    }

    res.json({
      hasActiveMission: true,
      currentMission: {
        id: mission.id,
        title: mission.title,
        description: mission.description,
        progress: currentAdMission.progress,
        target: mission.target,
        adsRemaining: adsRemaining > 0 ? adsRemaining : 0,
        progressPercentage: Math.round(progressPercentage),
        completed: currentAdMission.completed,
        claimed: currentAdMission.claimed,
        rewardTickets: mission.rewardTickets,
        rewardGems: mission.rewardGems
      },
      nextMission: nextMission ? {
        title: nextMission.title,
        description: nextMission.description,
        target: nextMission.target,
        rewardTickets: nextMission.rewardTickets,
        rewardGems: nextMission.rewardGems
      } : null,
      badgeMessage: adsRemaining > 0 
        ? `You're only ${adsRemaining} ads away from winning the ${mission.title} Badge!`
        : currentAdMission.claimed
          ? `${mission.title} Badge earned!`
          : `${mission.title} Badge ready to claim!`
    });
  } catch (err) {
    console.error('Error fetching user badge progress:', err);
    res.status(500).json({ error: 'Failed to fetch badge progress' });
  }
};

export const updateUserBalance = async (req, res) => {
  const { id } = req.params;
  const { balance } = req.body;
  try {
    const updated = await prisma.user.update({
      where: { id },
      data: { balance: parseFloat(balance) },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update user balance' });
  }
};

export const rejectWithdrawal = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  if (!reason) return res.status(400).json({ error: 'Rejection reason required' });

  try {
    const updated = await prisma.withdrawalRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
      },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reject withdrawal' });
  }
};

export const markWithdrawalAsPaid = async (req, res) => {
  const { id } = req.params;
  const { reference } = req.body;
  if (!reference) return res.status(400).json({ error: 'Transaction reference required' });

  try {
    const updated = await prisma.withdrawalRequest.update({
      where: { id },
      data: {
        status: 'PAID',
        transactionReference: reference,
      },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to mark withdrawal as paid' });
  }
};

export const getSettings = async (req, res) => {
  try {
    const settings = await prisma.setting.findMany();
    const mapped = Object.fromEntries(settings.map(s => [s.key, s.value]));
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
};

export const updateSetting = async (req, res) => {
  const { key, value } = req.body;
  if (!key || value === undefined) return res.status(400).json({ error: 'Key and value required' });

  try {
    const updated = await prisma.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) }
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update setting' });
  }
};

export const bulkUpdateSettings = async (req, res) => {
  const settings = req.body;
  
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Settings object required' });
  }

  try {
    const updates = Object.entries(settings).map(([key, value]) => 
      prisma.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) }
      })
    );

    await Promise.all(updates);
    
    // Return all settings after bulk update
    const allSettings = await prisma.setting.findMany();
    const mapped = Object.fromEntries(allSettings.map(s => [s.key, s.value]));
    
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to bulk update settings' });
  }
};

export const getRooms = async (req, res) => {
  try {
    const rooms = await prisma.lotteryRoom.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(rooms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
}

export const getRoomById = async (req, res) => {
  const { id } = req.params;
  try {
    const room = await prisma.lotteryRoom.findUnique({ where: { id } });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
}

export const createRoom = async (req, res) => {
  try {
    const room = await prisma.lotteryRoom.create({ data: req.body });
    res.status(201).json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create room' });
  }
}

export const updateRoom = async (req, res) => {
  const { id } = req.params;
  try {
    const room = await prisma.lotteryRoom.update({ where: { id }, data: req.body });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update room' });
  }
}

export const deleteRoom = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.lotteryRoom.delete({ where: { id } });
    res.json({ message: 'Room deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete room' });
  }
}

export const getAllLotteries = async (req, res) => {
  try {
    const draws = await prisma.lotteryInstance.findMany({
      include: {
        room: true,
        entries: true,
        winners: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { drawTime: 'asc' },
    });

    const formatted = draws.map((draw) => ({
      ...draw,
      participantCount: draw.entries.length,
      winnerCount: draw.winners.length,
      winners: draw.winners.map(w => ({
        userId: w.userId,
        email: w.user?.email,
        prize: w.prize,
      })),
      entries: undefined,
    }));

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch draws' });
  }
}

export const completeLottery = async (req, res) => {
  try {
    const draw = await prisma.lotteryInstance.findUnique({
      where: { id: req.params.id },
      include: { entries: true, room: true },
    });

    if (!draw || draw.status !== 'SCHEDULED') {
      return res.status(400).json({ error: 'Draw not available' });
    }

    const totalPrize = draw.room.payoutAmount;
    const shuffled = [...draw.entries].sort(() => 0.5 - Math.random());
    const winnerCount = Math.min(3, shuffled.length);
    const percentages = [0.45, 0.35, 0.2];
    let totalGiven = 0;

    for (let i = 0; i < winnerCount; i++) {
      const entry = shuffled[i];
      const prize = i < percentages.length
        ? totalPrize * percentages[i]
        : (totalPrize - totalGiven) / (winnerCount - i);
      totalGiven += prize;

      await prisma.lotteryWinner.create({
        data: {
          userId: entry.userId,
          instanceId: draw.id,
          prize,
        },
      });

      await prisma.user.update({
        where: { id: entry.userId },
        data: { balance: { increment: prize } },
      });
    }

    await prisma.lotteryInstance.update({
      where: { id: req.params.id },
      data: { status: 'COMPLETED' },
    });

    res.json({ message: 'Draw completed and winners assigned' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to complete draw' });
  }
}

export const cancelLottery = async (req, res) => {
  try {
    const updated = await prisma.lotteryInstance.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel draw' });
  }
}

export const enterLottery = async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];
  
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    const userId = payload.userId;
  
    const { id: instanceId } = req.params;
  
    try {
      const instance = await prisma.lotteryInstance.findUnique({
        where: { id: instanceId },
        include: { room: true },
      });
  
      if (!instance || instance.status !== 'SCHEDULED') {
        return res.status(400).json({ error: 'Invalid or closed lottery instance' });
      }

    //   // Check if user already entered this instance
    // const alreadyEntered = await prisma.lotteryEntry.findFirst({
    //   where: { userId, instanceId },
    // });

    // if (alreadyEntered) {
    //   return res.status(400).json({ error: 'You have already entered this draw' });
    // }

    // Check cooldown
    const lastEntry = await prisma.lotteryEntry.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        instance: {
          include: { room: true },
        },
      },
    });

    if (lastEntry && lastEntry.instance.room.id === instance.room.id && instance.room.joinCooldown) {
      const minutesAgo = differenceInMinutes(new Date(), lastEntry.createdAt);
      if (minutesAgo < instance.room.joinCooldown) {
        return res.status(400).json({
          error: `You must wait ${instance.room.joinCooldown - minutesAgo} more minute(s) to enter another ${instance.room.name} draw.`
        });
      }
    }

  
      const ticket = await prisma.ticket.findFirst({
        where: {
          userId,
          usedForRedemption: false,
          source: 'AD_WATCH',
        },
      });
  
      if (!ticket) return res.status(400).json({ error: 'No available ticket' });
  
      await prisma.lotteryEntry.create({
        data: {
          userId,
          instanceId,
          ticketId: ticket.id,
        },
      });
  
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { usedForRedemption: true },
      });
  
      res.json({ message: 'Successfully entered the lottery instance' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to enter lottery instance' });
    }
}

const getPaginatedHistoryResponse = async (req, res, userId: string) => {
  const startedAt = Date.now();
  const { page, limit, skip } = parsePageAndLimit(req.query);
  const section = typeof req.query.section === 'string' ? req.query.section : 'all';
  const source = typeof req.query.source === 'string' ? req.query.source : undefined;
  const from = typeof req.query.from === 'string' ? new Date(req.query.from) : undefined;
  const to = typeof req.query.to === 'string' ? new Date(req.query.to) : undefined;

  const ticketWhere: any = { userId };
  if (source) ticketWhere.source = source;
  if (from || to) {
    ticketWhere.createdAt = {};
    if (from) ticketWhere.createdAt.gte = from;
    if (to) ticketWhere.createdAt.lte = to;
  }

  const adWhere: any = { userId };
  if (from || to) {
    adWhere.watchedAt = {};
    if (from) adWhere.watchedAt.gte = from;
    if (to) adWhere.watchedAt.lte = to;
  }

  const entryWhere: any = { userId };
  if (from || to) {
    entryWhere.createdAt = {};
    if (from) entryWhere.createdAt.gte = from;
    if (to) entryWhere.createdAt.lte = to;
  }

  const rewardWhere: any = { userId };
  if (from || to) {
    rewardWhere.createdAt = {};
    if (from) rewardWhere.createdAt.gte = from;
    if (to) rewardWhere.createdAt.lte = to;
  }

  const [
    totalTicketsEarned,
    totalTicketsSpent,
    totalWins,
    totalPrizeAgg,
  ] = await Promise.all([
    prisma.ticket.count({ where: ticketWhere }),
    prisma.lotteryEntry.count({ where: entryWhere }),
    prisma.lotteryWinner.count({ where: rewardWhere }),
    prisma.lotteryWinner.aggregate({
      where: rewardWhere,
      _sum: { prize: true },
    }),
  ]);

  let adViews: any[] = [];
  let tickets: any[] = [];
  let entries: any[] = [];
  let rewards: any[] = [];
  const totals = { adViews: 0, tickets: 0, entries: 0, rewards: 0 };

  if (section === 'all' || section === 'adViews') {
    const [rows, count] = await Promise.all([
      prisma.adView.findMany({
        where: adWhere,
        orderBy: { watchedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.adView.count({ where: adWhere }),
    ]);
    adViews = rows;
    totals.adViews = count;
  }

  if (section === 'all' || section === 'tickets') {
    const [rows, count] = await Promise.all([
      prisma.ticket.findMany({
        where: ticketWhere,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.ticket.count({ where: ticketWhere }),
    ]);
    tickets = rows;
    totals.tickets = count;
  }

  if (section === 'all' || section === 'entries') {
    const [rows, count] = await Promise.all([
      prisma.lotteryEntry.findMany({
        where: entryWhere,
        include: {
          instance: {
            include: { room: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.lotteryEntry.count({ where: entryWhere }),
    ]);
    entries = rows;
    totals.entries = count;
  }

  if (section === 'all' || section === 'rewards') {
    const [rows, count] = await Promise.all([
      prisma.lotteryWinner.findMany({
        where: rewardWhere,
        include: {
          instance: {
            include: { room: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.lotteryWinner.count({ where: rewardWhere }),
    ]);
    rewards = rows;
    totals.rewards = count;
  }

  const durationMs = Date.now() - startedAt;
  if (durationMs >= 300) {
    logEndpointTiming(`GET ${req.path}`, startedAt, adViews.length + tickets.length + entries.length + rewards.length);
  }

  return res.json({
    section,
    adViews,
    tickets,
    entries: entries.map(e => ({
      instanceId: e.instanceId,
      drawTime: e.instance.drawTime,
      roomName: e.instance.room.name,
      createdAt: e.createdAt,
    })),
    rewards: rewards.map(r => ({
      instanceId: r.instanceId,
      drawTime: r.instance.drawTime,
      roomName: r.instance.room.name,
      prize: r.prize,
      createdAt: r.createdAt,
    })),
    summary: {
      totalTicketsEarned,
      totalTicketsSpent,
      totalWins,
      totalPrize: totalPrizeAgg._sum.prize || 0,
    },
    pagination: {
      page,
      limit,
      section,
      totals,
      hasNextPage: section === 'all'
        ? Object.values(totals).some((total) => page * limit < total)
        : page * limit < (totals[section as keyof typeof totals] || 0),
    },
    meta: {
      generatedAt: new Date().toISOString(),
      durationMs,
      cached: false,
    },
  });
};

export const getUsersHistory = async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
  const userId = payload.userId;

  try {
    return await getPaginatedHistoryResponse(req, res, userId);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user history' });
  }
}

export const getUsersHistoryAdmin = async (req, res) => {
  const userId = req.params.id;

  try {
    return await getPaginatedHistoryResponse(req, res, userId);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user history' });
  }
}
export const getTicketStats = async (req, res) => {
  const startedAt = Date.now();
  try {
    const [totalTickets, usedTickets, sourceGroups, recentActivity, topUsersRaw] = await Promise.all([
      prisma.ticket.count(),
      prisma.ticket.count({ where: { usedForRedemption: true } }),
      prisma.ticket.groupBy({
        by: ['source'],
        _count: { source: true },
      }),
      prisma.ticket.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      }),
      prisma.$queryRaw<Array<{
        userId: string;
        email: string | null;
        totalTickets: bigint;
        availableTickets: bigint;
      }>>(Prisma.sql`
        SELECT 
          t."userId" as "userId",
          u.email as email,
          COUNT(*)::bigint as "totalTickets",
          SUM(CASE WHEN t."usedForRedemption" = false THEN 1 ELSE 0 END)::bigint as "availableTickets"
        FROM "Ticket" t
        LEFT JOIN "User" u ON u.id = t."userId"
        GROUP BY t."userId", u.email
        ORDER BY COUNT(*) DESC
        LIMIT 10
      `),
    ]);

    const availableTickets = totalTickets - usedTickets;
    const bySource = sourceGroups.reduce((acc, group) => {
      acc[group.source] = group._count.source;
      return acc;
    }, {} as Record<string, number>);

    const topUsers = topUsersRaw.map((row) => ({
      userId: row.userId,
      email: row.email,
      totalTickets: Number(row.totalTickets),
      availableTickets: Number(row.availableTickets),
    }));

    res.json({
      totalTickets,
      availableTickets,
      usedTickets,
      bySource,
      recentActivity: recentActivity.map(ticket => ({
        id: ticket.id,
        userId: ticket.userId,
        userEmail: ticket.user?.email || null,
        source: ticket.source,
        createdAt: ticket.createdAt,
        usedForRedemption: ticket.usedForRedemption,
      })),
      topUsers,
    });
  } catch (err) {
    console.error('Error fetching ticket stats:', err);
    res.status(500).json({ error: 'Failed to fetch ticket statistics' });
  } finally {
    logEndpointTiming('GET /api/admin/tickets/stats', startedAt, 50);
  }
}

export const getUserDetails = async (req, res) => {
  const userId = req.params.id;

  try {
    // Fetch user with all related data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tickets: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        userBadges: {
          include: {
            badge: true,
          },
          orderBy: { unlockedAt: 'desc' },
        },
        claimedPackages: {
          include: {
            package: true,
          },
          orderBy: { claimedAt: 'desc' },
          take: 10,
        },
        redeemedGiftCards: {
          include: {
            giftCard: {
              include: {
                package: true,
              },
            },
          },
          orderBy: { redeemedAt: 'desc' },
          take: 10,
        },
        devices: {
          orderBy: { lastUsed: 'desc' },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate ticket statistics
    const ticketsBySource = {
      AD_WATCH: user.tickets.filter(t => t.source === 'AD_WATCH').length,
      MISSION: user.tickets.filter(t => t.source === 'MISSION').length,
      BADGE: user.tickets.filter(t => t.source === 'BADGE').length,
      REFERRAL: user.tickets.filter(t => t.source === 'REFERRAL').length,
    };

    const totalTicketsSpent = user.tickets.filter(t => t.usedForRedemption).length;

    // Calculate gift card stats
    const totalValueRedeemed = user.redeemedGiftCards.reduce((sum, r) => {
      return sum + (r.giftCard?.package?.value || 0);
    }, 0);

    // Format badges (only unlocked ones)
    const badges = user.userBadges
      .filter(ub => ub.isUnlocked)
      .map(ub => ({
        id: ub.badge.id,
        name: ub.badge.name,
        description: ub.badge.description,
        earnedAt: ub.unlockedAt || ub.createdAt,
      }));

    // Format recent tickets
    const recentTickets = user.tickets.slice(0, 10).map(t => ({
      id: t.id,
      source: t.source,
      createdAt: t.createdAt,
      usedForRedemption: t.usedForRedemption,
    }));

    // Format recent gift cards
    const recentGiftCards = [
      ...user.claimedPackages.map(cp => ({
        id: cp.id,
        packageName: cp.package.packageName,
        value: cp.package.value,
        claimedAt: cp.claimedAt,
        redeemedAt: null,
      })),
      ...user.redeemedGiftCards.map(rg => ({
        id: rg.id,
        packageName: rg.giftCard?.package?.packageName || 'Unknown',
        value: rg.giftCard?.package?.value || 0,
        claimedAt: null,
        redeemedAt: rg.redeemedAt,
      })),
    ].sort((a, b) => {
      const dateA = new Date(a.redeemedAt || a.claimedAt || 0);
      const dateB = new Date(b.redeemedAt || b.claimedAt || 0);
      return dateB.getTime() - dateA.getTime();
    }).slice(0, 10);

    // Format devices
    const devices = user.devices.map(d => ({
      id: d.id,
      deviceName: `${d.platform || 'Unknown'} - ${d.deviceType}`,
      lastActive: d.lastUsed,
    }));

    // Get live counts (same as mobile app)
    const totalTicketsLive = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });
    
    const totalAdsWatchedLive = await prisma.adView.count({
      where: { userId: user.id },
    });

    // Build response
    const userDetails = {
      // Basic info
      id: user.id,
      email: user.email,
      username: user.username,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      isBanned: user.isBanned,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,

      // Financial
      balance: user.balance,
      totalTicketsEarned: totalTicketsLive,  // Use live count
      totalTicketsSpent: totalTicketsSpent,
      totalValueRedeemed: totalValueRedeemed,

      // Engagement
      totalAdsWatched: totalAdsWatchedLive,  // Use live count
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      xp: user.xp,
      totalMissionsCompleted: user.totalMissionsCompleted,
      totalReferrals: user.totalReferrals,

      // Detailed data
      badges: badges,
      ticketsBySource: ticketsBySource,
      recentTickets: recentTickets,
      claimedGiftCards: user.claimedPackages.length,
      redeemedGiftCards: user.redeemedGiftCards.length,
      recentGiftCards: recentGiftCards,

      // Preferences
      emailNotificationsEnabled: user.emailNotificationsEnabled,
      pushNotificationsEnabled: user.pushNotificationsEnabled,
      devices: devices,
    };

    res.json(userDetails);
  } catch (err) {
    console.error('Error fetching user details:', err);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
};

export const getAllBadges = async (req, res) => {
  try {
    const badges = await prisma.badge.findMany({
      include: {
        _count: {
          select: { userBadges: true }
        }
      },
      orderBy: { sortOrder: 'asc' }
    });
    
    res.json(badges);
  } catch (err) {
    console.error('Error fetching badges:', err);
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
};

export const getAllMissions = async (req, res) => {
  try {
    const missions = await prisma.mission.findMany({
      include: {
        _count: {
          select: { userProgress: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(missions);
  } catch (err) {
    console.error('Error fetching missions:', err);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
};

export const getBadgesMissionsStats = async (req, res) => {
  try {
    const [
      totalBadges,
      activeBadges,
      totalMissions,
      activeMissions,
      badgesUnlocked,
      missionsCompleted
    ] = await Promise.all([
      prisma.badge.count(),
      prisma.badge.count({ where: { isActive: true } }),
      prisma.mission.count(),
      prisma.mission.count({ where: { isActive: true } }),
      prisma.userBadge.count({ where: { isUnlocked: true } }),
      prisma.userMissionProgress.count({ where: { completed: true } })
    ]);

    res.json({
      totalBadges,
      activeBadges,
      totalMissions,
      activeMissions,
      badgesUnlocked,
      missionsCompleted
    });
  } catch (err) {
    console.error('Error fetching badges/missions stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

export const toggleBadge = async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  try {
    const badge = await prisma.badge.update({
      where: { id },
      data: { isActive }
    });

    res.json(badge);
  } catch (err) {
    console.error('Error toggling badge:', err);
    res.status(500).json({ error: 'Failed to toggle badge' });
  }
};

export const toggleMission = async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  try {
    const mission = await prisma.mission.update({
      where: { id },
      data: { isActive }
    });

    res.json(mission);
  } catch (err) {
    console.error('Error toggling mission:', err);
    res.status(500).json({ error: 'Failed to toggle mission' });
  }
};

// ============================================
// NOTIFICATION MANAGEMENT
// ============================================

/**
 * Send notification to specific user(s)
 */
export const sendNotification = async (req, res) => {
  const { userIds, title, body, imageUrl, type, category, data } = req.body;

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'User IDs array required' });
  }

  if (!title || !body) {
    return res.status(400).json({ error: 'Title and body required' });
  }

  try {
    const notifications = await Promise.all(
      userIds.map(userId =>
        prisma.pushNotification.create({
          data: {
            userId,
            title,
            body,
            imageUrl,
            type: type || 'SYSTEM_ANNOUNCEMENT',
            category: category || 'admin',
            data: data || null,
            status: 'SENT',
            sentAt: new Date()
          }
        })
      )
    );

    res.json({
      success: true,
      sent: notifications.length,
      notifications
    });
  } catch (err) {
    console.error('Error sending notifications:', err);
    res.status(500).json({ error: 'Failed to send notifications' });
  }
};

/**
 * Broadcast notification to all users
 */
export const broadcastNotification = async (req, res) => {
  const { title, body, imageUrl, type, category, data, userFilter } = req.body;

  if (!title || !body) {
    return res.status(400).json({ error: 'Title and body required' });
  }

  try {
    // Get users based on filter
    let whereClause: any = {};
    
    if (userFilter === 'active') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      whereClause.lastLoginAt = { gte: thirtyDaysAgo };
    } else if (userFilter === 'verified') {
      whereClause.isVerified = true;
    } else if (userFilter === 'withDevices') {
      whereClause.devices = { some: {} };
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: { id: true }
    });

    const notifications = await Promise.all(
      users.map(user =>
        prisma.pushNotification.create({
          data: {
            userId: user.id,
            title,
            body,
            imageUrl,
            type: type || 'SYSTEM_ANNOUNCEMENT',
            category: category || 'admin',
            data: data || null,
            status: 'SENT',
            sentAt: new Date()
          }
        })
      )
    );

    res.json({
      success: true,
      sent: notifications.length,
      targetUsers: users.length
    });
  } catch (err) {
    console.error('Error broadcasting notification:', err);
    res.status(500).json({ error: 'Failed to broadcast notification' });
  }
};

/**
 * Get notification history with pagination
 */
export const getNotificationHistory = async (req, res) => {
  const { page, limit, skip } = parsePageAndLimit(req.query);

  try {
    const [notifications, total] = await Promise.all([
      prisma.pushNotification.findMany({
        take: limit,
        skip,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, email: true, username: true }
          }
        }
      }),
      prisma.pushNotification.count()
    ]);

    res.json({
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Error fetching notification history:', err);
    res.status(500).json({ error: 'Failed to fetch notification history' });
  }
};

/**
 * Get notification statistics
 */
export const getNotificationStats = async (req, res) => {
  try {
    const [
      total,
      sent,
      delivered,
      read,
      failed,
      byType,
      recentActivity
    ] = await Promise.all([
      // Total notifications
      prisma.pushNotification.count(),
      
      // Sent notifications
      prisma.pushNotification.count({ where: { status: 'SENT' } }),
      
      // Delivered notifications
      prisma.pushNotification.count({ where: { status: 'DELIVERED' } }),
      
      // Read notifications
      prisma.pushNotification.count({ where: { status: 'READ' } }),
      
      // Failed notifications
      prisma.pushNotification.count({ where: { status: 'FAILED' } }),
      
      // By type
      prisma.pushNotification.groupBy({
        by: ['type'],
        _count: { id: true }
      }),
      
      // Recent activity (last 7 days)
      prisma.pushNotification.groupBy({
        by: ['status'],
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        },
        _count: { id: true }
      })
    ]);

    // Calculate engagement rate
    const engagementRate = delivered > 0 ? ((read / delivered) * 100).toFixed(2) : '0';

    res.json({
      total,
      sent,
      delivered,
      read,
      failed,
      engagementRate: parseFloat(engagementRate),
      byType: byType.map(t => ({
        type: t.type,
        count: t._count.id
      })),
      last7Days: recentActivity.map(r => ({
        status: r.status,
        count: r._count.id
      }))
    });
  } catch (err) {
    console.error('Error fetching notification stats:', err);
    res.status(500).json({ error: 'Failed to fetch notification stats' });
  }
};

/**
 * Get notification templates
 */
export const getNotificationTemplates = async (req, res) => {
  try {
    const templates = await prisma.notificationTemplate.findMany({
      where: { isActive: true },
      orderBy: { category: 'asc' }
    });

    res.json(templates);
  } catch (err) {
    console.error('Error fetching templates:', err);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
};

// ============================================
// PACKAGE MANAGEMENT
// ============================================

/**
 * Get all packages with statistics
 */
export const getAllPackages = async (req, res) => {
  try {
    const packages = await prisma.package.findMany({
      orderBy: { value: 'asc' },
      include: {
        _count: {
          select: {
            giftCards: true,
            claimedPackages: true
          }
        },
        giftCards: {
          where: { isUsed: false },
          select: { id: true }
        }
      }
    });

    const packagesWithStats = packages.map(pkg => ({
      id: pkg.id,
      packageName: pkg.packageName,
      value: pkg.value,
      minTickets: pkg.minTickets,
      isActive: pkg.isActive,
      description: pkg.description,
      imageUrl: pkg.imageUrl,
      createdAt: pkg.createdAt,
      updatedAt: pkg.updatedAt,
      totalGiftCards: pkg._count.giftCards,
      availableGiftCards: pkg.giftCards.length,
      totalClaimed: pkg._count.claimedPackages
    }));

    res.json(packagesWithStats);
  } catch (err) {
    console.error('Error fetching packages:', err);
    res.status(500).json({ error: 'Failed to fetch packages' });
  }
};

/**
 * Create a new package
 */
export const createPackage = async (req, res) => {
  const { packageName, value, minTickets, description, imageUrl } = req.body;

  if (!packageName || !value || !minTickets) {
    return res.status(400).json({ error: 'Package name, value, and minimum tickets are required' });
  }

  try {
    const package_data = await prisma.package.create({
      data: {
        packageName,
        value: parseFloat(value),
        minTickets: parseInt(minTickets),
        description: description || null,
        imageUrl: imageUrl || null,
        isActive: true
      }
    });

    res.json({ success: true, package: package_data });
  } catch (err: any) {
    console.error('Error creating package:', err);
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'Package name already exists' });
    }
    res.status(500).json({ error: 'Failed to create package' });
  }
};

/**
 * Update a package
 */
export const updatePackage = async (req, res) => {
  const { id } = req.params;
  const { packageName, value, minTickets, description, imageUrl, isActive } = req.body;

  try {
    const updateData: any = {};
    if (packageName !== undefined) updateData.packageName = packageName;
    if (value !== undefined) updateData.value = parseFloat(value);
    if (minTickets !== undefined) updateData.minTickets = parseInt(minTickets);
    if (description !== undefined) updateData.description = description;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (isActive !== undefined) updateData.isActive = isActive;

    const package_data = await prisma.package.update({
      where: { id },
      data: updateData
    });

    res.json({ success: true, package: package_data });
  } catch (err: any) {
    console.error('Error updating package:', err);
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Package not found' });
    }
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'Package name already exists' });
    }
    res.status(500).json({ error: 'Failed to update package' });
  }
};

/**
 * Delete a package
 */
export const deletePackage = async (req, res) => {
  const { id } = req.params;

  try {
    // Check if package has any gift cards
    const giftCardCount = await prisma.giftCard.count({
      where: { packageId: id }
    });

    if (giftCardCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete package with existing gift cards. Deactivate it instead.' 
      });
    }

    await prisma.package.delete({
      where: { id }
    });

    res.json({ success: true, message: 'Package deleted successfully' });
  } catch (err: any) {
    console.error('Error deleting package:', err);
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Package not found' });
    }
    res.status(500).json({ error: 'Failed to delete package' });
  }
};

/**
 * Toggle package active status
 */
export const togglePackageStatus = async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  try {
    const package_data = await prisma.package.update({
      where: { id },
      data: { isActive }
    });

    res.json({ success: true, package: package_data });
  } catch (err) {
    console.error('Error toggling package status:', err);
    res.status(500).json({ error: 'Failed to toggle package status' });
  }
};

const buildGiftCardHistoryWhere = (query: Record<string, unknown>): Prisma.ClaimedPackageWhereInput => {
  const {
    from,
    to,
    redeemedFrom,
    redeemedTo,
    packageId,
    email,
    username,
    batchId,
    status = 'all',
  } = query;

  const where: Prisma.ClaimedPackageWhereInput = {};
  const giftCardWhere: Prisma.GiftCardWhereInput = {};

  if (typeof packageId === 'string' && packageId.trim()) {
    where.packageId = packageId.trim();
  }

  if (from || to) {
    where.claimedAt = {};
    if (typeof from === 'string') {
      const fromDate = new Date(from);
      if (!Number.isNaN(fromDate.getTime())) where.claimedAt.gte = fromDate;
    }
    if (typeof to === 'string') {
      const toDate = new Date(to);
      if (!Number.isNaN(toDate.getTime())) where.claimedAt.lte = toDate;
    }
  }

  const emailTerm = typeof email === 'string' ? email.trim() : '';
  const usernameTerm = typeof username === 'string' ? username.trim() : '';
  if (emailTerm && usernameTerm) {
    where.user = {
      OR: [
        { email: { contains: emailTerm, mode: 'insensitive' } },
        { username: { contains: usernameTerm, mode: 'insensitive' } },
      ],
    };
  } else if (emailTerm) {
    where.user = { email: { contains: emailTerm, mode: 'insensitive' } };
  } else if (usernameTerm) {
    where.user = { username: { contains: usernameTerm, mode: 'insensitive' } };
  }

  if (typeof batchId === 'string' && batchId.trim()) {
    giftCardWhere.batchId = batchId.trim();
  }

  const redeemedAtFilter: Prisma.DateTimeFilter = {};
  if (typeof redeemedFrom === 'string') {
    const fromDate = new Date(redeemedFrom);
    if (!Number.isNaN(fromDate.getTime())) redeemedAtFilter.gte = fromDate;
  }
  if (typeof redeemedTo === 'string') {
    const toDate = new Date(redeemedTo);
    if (!Number.isNaN(toDate.getTime())) redeemedAtFilter.lte = toDate;
  }
  const hasRedeemedDateFilter = Object.keys(redeemedAtFilter).length > 0;

  if (status === 'unredeemed') {
    giftCardWhere.redemption = { is: null };
  } else if (status === 'redeemed' || hasRedeemedDateFilter) {
    giftCardWhere.redemption = {
      is: hasRedeemedDateFilter ? { redeemedAt: redeemedAtFilter } : {},
    };
  }

  if (Object.keys(giftCardWhere).length > 0) {
    where.giftCard = giftCardWhere;
  }

  return where;
};

/**
 * GET /api/admin/gift-cards/history
 * Paginated claim/redemption timeline for support and accounting.
 */
export const getGiftCardHistory = async (req, res) => {
  const startedAt = Date.now();
  try {
    const { sortOrder = 'desc', page, limit } = req.query;
    const where = buildGiftCardHistoryWhere(req.query as Record<string, unknown>);
    const { page: pageNumber, limit: pageSize, skip } = parsePageAndLimit({ page, limit });
    const orderDirection = String(sortOrder).toLowerCase() === 'asc' ? 'asc' : 'desc';

    const redeemedWhere: Prisma.ClaimedPackageWhereInput = {
      AND: [where, { giftCard: { redemption: { is: {} } } }],
    };

    const [claims, total, redeemedCount, ticketsAgg, claimsByPackage] = await Promise.all([
      prisma.claimedPackage.findMany({
        where,
        orderBy: { claimedAt: orderDirection },
        skip,
        take: pageSize,
        select: {
          id: true,
          userId: true,
          packageId: true,
          giftCardId: true,
          ticketsSpent: true,
          claimedAt: true,
          claimIP: true,
          userAgent: true,
          user: {
            select: {
              email: true,
              username: true,
            },
          },
          package: {
            select: {
              packageName: true,
              value: true,
            },
          },
          giftCard: {
            select: {
              batchId: true,
              redemption: {
                select: {
                  id: true,
                  redeemedAt: true,
                  redeemedIP: true,
                  userAgent: true,
                },
              },
            },
          },
        },
      }),
      prisma.claimedPackage.count({ where }),
      prisma.claimedPackage.count({ where: redeemedWhere }),
      prisma.claimedPackage.aggregate({
        where,
        _sum: { ticketsSpent: true },
      }),
      prisma.claimedPackage.groupBy({
        by: ['packageId'],
        where,
        _count: { id: true },
      }),
    ]);

    const packageIds = claimsByPackage.map((row) => row.packageId);
    const packages =
      packageIds.length > 0
        ? await prisma.package.findMany({
            where: { id: { in: packageIds } },
            select: { id: true, value: true },
          })
        : [];
    const packageValueById = new Map(packages.map((pkg) => [pkg.id, pkg.value]));
    const totalValueUsd = claimsByPackage.reduce((sum, row) => {
      const value = packageValueById.get(row.packageId) ?? 0;
      return sum + value * row._count.id;
    }, 0);
    const totalPages = Math.ceil(total / pageSize);

    const data = claims.map((claim) => {
      const redemption = claim.giftCard?.redemption;
      return {
        id: claim.id,
        giftCardId: claim.giftCardId,
        userId: claim.userId,
        userEmail: claim.user.email,
        username: claim.user.username,
        packageId: claim.packageId,
        packageName: claim.package.packageName,
        packageValue: claim.package.value,
        ticketsSpent: claim.ticketsSpent,
        batchId: claim.giftCard?.batchId ?? null,
        claimedAt: claim.claimedAt,
        claimIP: claim.claimIP,
        claimUserAgent: claim.userAgent,
        status: redemption ? 'REDEEMED' : 'CLAIMED',
        redeemedAt: redemption?.redeemedAt ?? null,
        redemptionId: redemption?.id ?? null,
        redeemedIP: redemption?.redeemedIP ?? null,
        redeemedUserAgent: redemption?.userAgent ?? null,
      };
    });

    res.json({
      data,
      summary: {
        totalClaims: total,
        redeemedCount,
        unredeemedCount: total - redeemedCount,
        totalTicketsSpent: ticketsAgg._sum.ticketsSpent ?? 0,
        totalValueUsd: Number(totalValueUsd.toFixed(2)),
      },
      pagination: {
        total,
        page: pageNumber,
        pageSize,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1,
      },
      meta: {
        generatedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt,
        filtersApplied: {
          from: req.query.from ?? null,
          to: req.query.to ?? null,
          redeemedFrom: req.query.redeemedFrom ?? null,
          redeemedTo: req.query.redeemedTo ?? null,
          packageId: req.query.packageId ?? null,
          email: req.query.email ?? null,
          username: req.query.username ?? null,
          batchId: req.query.batchId ?? null,
          status: req.query.status ?? 'all',
        },
      },
    });
  } catch (err) {
    console.error('Error fetching gift card history:', err);
    res.status(500).json({ error: 'Failed to fetch gift card history' });
  } finally {
    logEndpointTiming('GET /api/admin/gift-cards/history', startedAt);
  }
};

// 📊 AUDIT LOGS: Get all audit logs with filters
export const getAuditLogs = async (req, res) => {
  try {
    const { adminEmail, action, entity, startDate, endDate, page, limit } = req.query;
    
    const filters: any = {};
    if (adminEmail) filters.adminEmail = adminEmail as string;
    if (action) filters.action = action as string;
    if (entity) filters.entity = entity as string;
    if (startDate) filters.startDate = new Date(startDate as string);
    if (endDate) filters.endDate = new Date(endDate as string);
    if (page) filters.page = parseInt(page as string);
    if (limit) filters.limit = parseInt(limit as string);
    
    const result = await auditLogService.getLogs(filters);
    res.json(result);
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
};

// 📊 AUDIT LOGS: Get audit log statistics
export const getAuditLogStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const filters: any = {};
    if (startDate) filters.startDate = new Date(startDate as string);
    if (endDate) filters.endDate = new Date(endDate as string);
    
    const stats = await auditLogService.getStats(filters);
    res.json(stats);
  } catch (err) {
    console.error('Error fetching audit log stats:', err);
    res.status(500).json({ error: 'Failed to fetch audit log stats' });
  }
};

// 📈 ANALYTICS: Get comprehensive analytics data
export const getAnalytics = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const parsedDays = parseInt(days as string, 10);
    const daysCount = Number.isFinite(parsedDays) ? Math.min(Math.max(parsedDays, 1), 90) : 30;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysCount);
    startDate.setHours(0, 0, 0, 0);

    // User Growth - Daily new users
    const userGrowth = await prisma.$queryRaw`
      SELECT 
        DATE("User"."createdAt") as date,
        COUNT(*)::int as count
      FROM "User"
      WHERE "User"."createdAt" >= ${startDate}
      GROUP BY DATE("User"."createdAt")
      ORDER BY date ASC
    `;

    // Engagement Metrics - Daily ad views and tickets
    const engagementMetrics = await prisma.$queryRaw`
      SELECT 
        DATE("AdView"."watchedAt") as date,
        COUNT(*)::int as ads_watched
      FROM "AdView"
      WHERE "AdView"."watchedAt" >= ${startDate}
      GROUP BY DATE("AdView"."watchedAt")
      ORDER BY date ASC
    `;

    const ticketMetrics = await prisma.$queryRaw`
      SELECT 
        DATE("Ticket"."createdAt") as date,
        COUNT(*)::int as tickets_created
      FROM "Ticket"
      WHERE "Ticket"."createdAt" >= ${startDate}
      GROUP BY DATE("Ticket"."createdAt")
      ORDER BY date ASC
    `;

    // Revenue Trends - Gift card redemptions by value
    const revenueTrends = await prisma.$queryRaw`
      SELECT 
        DATE(rg."redeemedAt") as date,
        SUM(p.value)::float as revenue,
        COUNT(*)::int as redemptions
      FROM "RedeemedGiftCard" rg
      LEFT JOIN "GiftCard" gc ON rg."giftCardId" = gc.id
      LEFT JOIN "Package" p ON gc."packageId" = p.id
      WHERE rg."redeemedAt" >= ${startDate}
      GROUP BY DATE(rg."redeemedAt")
      ORDER BY date ASC
    `;

    // User Activity Funnel
    const totalUsers = await prisma.user.count();
    const usersWithAds = await prisma.user.count({
      where: {
        ads: {
          some: {}
        }
      }
    });
    const usersWithTickets = await prisma.user.count({
      where: {
        tickets: {
          some: {}
        }
      }
    });
    const usersWithRedemptions = await prisma.user.count({
      where: {
        redeemedGiftCards: {
          some: {}
        }
      }
    });

    // Top Users by Activity
    const topUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        _count: {
          select: {
            ads: true,
            tickets: true,
          }
        }
      },
      orderBy: {
        ads: {
          _count: 'desc'
        }
      },
      take: 10
    });

    // Badge Distribution
    const badgeDistribution = await prisma.userBadge.groupBy({
      by: ['badgeId'],
      where: {
        isUnlocked: true
      },
      _count: true
    });

    const badges = await prisma.badge.findMany({
      where: {
        id: {
          in: badgeDistribution.map(b => b.badgeId)
        }
      }
    });

    const badgeStats = badgeDistribution.map(stat => {
      const badge = badges.find(b => b.id === stat.badgeId);
      return {
        name: badge?.name || 'Unknown',
        count: stat._count
      };
    });

    // Active Users Trend (users who performed actions in last 30 days)
    const activeUsersTrend = await prisma.$queryRaw`
      SELECT 
        DATE("User"."lastLoginAt") as date,
        COUNT(DISTINCT "User"."id")::int as active_users
      FROM "User"
      WHERE "User"."lastLoginAt" >= ${startDate}
      GROUP BY DATE("User"."lastLoginAt")
      ORDER BY date ASC
    `;

    res.json({
      userGrowth,
      engagementMetrics,
      ticketMetrics,
      revenueTrends,
      conversionFunnel: {
        totalUsers,
        usersWithAds,
        usersWithTickets,
        usersWithRedemptions,
        conversionRates: {
          signupToAd: ((usersWithAds / totalUsers) * 100).toFixed(2),
          adToTicket: ((usersWithTickets / usersWithAds) * 100).toFixed(2),
          ticketToRedemption: ((usersWithRedemptions / usersWithTickets) * 100).toFixed(2)
        }
      },
      topUsers,
      badgeStats,
      activeUsersTrend
    });
  } catch (err) {
    console.error('Error fetching analytics:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

