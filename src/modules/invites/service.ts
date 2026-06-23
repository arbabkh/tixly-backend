import { prisma } from '../../lib/prisma';
import {
  generateInviteCode,
  isValidInviteCodeFormat,
  getInviteCodeExpirationDate,
} from '../../utils/inviteCodeGenerator';
import { MissionsService } from '../../services/missionsService';
import { BadgeService } from '../../services/badgeService';
import { MissionHooks } from '../../utils/missionHooks';
import { REFERRAL_CONFIG } from '../../config/referrals';

export class InviteService {
  static async generateInviteCode(userId: string) {
    const existingCode = await prisma.inviteCode.findFirst({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (existingCode) {
      return {
        code: existingCode.code,
        createdAt: existingCode.createdAt,
        expiresAt: existingCode.expiresAt,
        usageCount: existingCode.usageCount,
      };
    }

    let code = generateInviteCode();
    while (await prisma.inviteCode.findUnique({ where: { code } })) {
      code = generateInviteCode();
    }

    const inviteCode = await prisma.inviteCode.create({
      data: {
        code,
        userId,
        expiresAt: getInviteCodeExpirationDate(),
      },
    });

    return {
      code: inviteCode.code,
      createdAt: inviteCode.createdAt,
      expiresAt: inviteCode.expiresAt,
      usageCount: inviteCode.usageCount,
    };
  }

  static async getUserInviteCode(userId: string) {
    const inviteCode = await prisma.inviteCode.findFirst({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (!inviteCode) return null;

    return {
      code: inviteCode.code,
      createdAt: inviteCode.createdAt,
      expiresAt: inviteCode.expiresAt,
      usageCount: inviteCode.usageCount,
    };
  }

  static async validateInviteCodeByString(code: string) {
    if (!isValidInviteCodeFormat(code)) {
      return { valid: false, message: 'Invalid invite code format' };
    }

    const inviteCode = await prisma.inviteCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!inviteCode || !inviteCode.isActive || inviteCode.expiresAt < new Date()) {
      return { valid: false, message: 'Invite code not found or expired' };
    }

    return { valid: true, code: inviteCode.code };
  }

  /**
   * Apply invite code — creates PENDING referral; referrer paid after referee qualifies (ads watched).
   */
  static async handleReferralSignup(inviteCode: string, refereeId: string) {
    if (!isValidInviteCodeFormat(inviteCode)) {
      throw new Error('Invalid invite code format');
    }

    const code = await prisma.inviteCode.findUnique({
      where: { code: inviteCode.toUpperCase() },
    });

    if (!code) throw new Error('Invite code not found');
    if (!code.isActive) throw new Error('Invite code is inactive');
    if (code.expiresAt < new Date()) throw new Error('Invite code has expired');
    if (code.maxUsages >= 0 && code.usageCount >= code.maxUsages) {
      throw new Error('Invite code has reached maximum uses');
    }

    if (code.userId === refereeId) {
      throw new Error('You cannot use your own invite code');
    }

    const referee = await prisma.user.findUnique({
      where: { id: refereeId },
      select: { createdAt: true, isBanned: true },
    });
    if (!referee) throw new Error('User not found');
    if (referee.isBanned) throw new Error('Account is not eligible for referrals');

    const accountAgeHours = (Date.now() - referee.createdAt.getTime()) / (1000 * 60 * 60);
    if (accountAgeHours > REFERRAL_CONFIG.maxAccountAgeHoursToApply) {
      throw new Error(
        `Invite codes can only be applied within ${REFERRAL_CONFIG.maxAccountAgeHoursToApply} hours of signup`
      );
    }

    const existingReferral = await prisma.referral.findUnique({
      where: { refereeId },
    });
    if (existingReferral) {
      throw new Error('User already has a referral');
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const referralsToday = await prisma.referral.count({
      where: {
        referrerId: code.userId,
        createdAt: { gte: todayStart },
      },
    });
    if (referralsToday >= REFERRAL_CONFIG.maxReferralsPerReferrerPerDay) {
      throw new Error('This invite code has reached its daily referral limit. Try again tomorrow.');
    }

    const signupTickets = REFERRAL_CONFIG.refereeSignupTickets;

    const referral = await prisma.$transaction(async (tx) => {
      const ref = await tx.referral.create({
        data: {
          inviteCodeId: code.id,
          referrerId: code.userId,
          refereeId,
          status: 'PENDING',
        },
      });

      await tx.inviteCode.update({
        where: { id: code.id },
        data: { usageCount: { increment: 1 } },
      });

      await tx.ticket.createMany({
        data: Array.from({ length: signupTickets }, () => ({
          userId: refereeId,
          source: 'REFERRAL_SIGNUP',
        })),
      });

      await tx.user.update({
        where: { id: refereeId },
        data: { totalTicketsEarned: { increment: signupTickets } },
      });

      return ref;
    });

    await this.tryCompleteReferralQualification(refereeId);

    return {
      referral,
      refereeTicketsAwarded: signupTickets,
      referrerTicketsAwarded: 0,
      status: referral.status,
      qualifiesAfterAds: REFERRAL_CONFIG.refereeMinAdsToQualify,
    };
  }

  /**
   * When referee watches enough ads, complete referral and pay referrer.
   */
  static async tryCompleteReferralQualification(refereeId: string) {
    const referral = await prisma.referral.findUnique({
      where: { refereeId },
      include: { inviteCode: true },
    });

    if (!referral || referral.status !== 'PENDING') {
      return null;
    }

    const adsWatched = await prisma.adView.count({ where: { userId: refereeId } });
    if (adsWatched < REFERRAL_CONFIG.refereeMinAdsToQualify) {
      return { pending: true, adsWatched, adsRequired: REFERRAL_CONFIG.refereeMinAdsToQualify };
    }

    const referrerTickets = REFERRAL_CONFIG.referrerRewardTickets;

    await prisma.$transaction(async (tx) => {
      const updated = await tx.referral.updateMany({
        where: { id: referral.id, status: 'PENDING' },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });

      if (updated.count === 0) return;

      await tx.ticket.createMany({
        data: Array.from({ length: referrerTickets }, () => ({
          userId: referral.referrerId,
          source: 'REFERRAL',
        })),
      });

      await tx.user.update({
        where: { id: referral.referrerId },
        data: {
          totalReferrals: { increment: 1 },
          totalTicketsEarned: { increment: referrerTickets },
        },
      });
    });

    const completed = await prisma.referral.findUnique({ where: { id: referral.id } });
    if (completed?.status !== 'COMPLETED') {
      return null;
    }

    await MissionHooks.onFriendInvited(referral.referrerId);
    await BadgeService.checkAndUpdateBadgeProgress(referral.referrerId);

    return {
      completed: true,
      referrerId: referral.referrerId,
      referrerTicketsAwarded: referrerTickets,
    };
  }

  static async getReferralStats(userId: string) {
    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
    });

    const completed = referrals.filter((r) => r.status === 'COMPLETED').length;
    const pending = referrals.filter((r) => r.status === 'PENDING').length;

    return {
      totalReferrals: referrals.length,
      completedReferrals: completed,
      pendingReferrals: pending,
      ticketsEarned: completed * REFERRAL_CONFIG.referrerRewardTickets,
      referrerRewardTickets: REFERRAL_CONFIG.referrerRewardTickets,
      refereeQualifyAds: REFERRAL_CONFIG.refereeMinAdsToQualify,
    };
  }

  static async getReferralList(userId: string) {
    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
      include: {
        referee: {
          select: { username: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return referrals.map((r) => ({
      username: r.referee.username,
      status: r.status,
      joinedAt: r.referee.createdAt,
      invitedAt: r.createdAt,
      completedAt: r.completedAt,
    }));
  }
}
