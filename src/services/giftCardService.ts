import crypto from 'crypto';
import { prisma } from '../lib/prisma';

function getEncryptionKey(): string {
  const key = process.env.GIFT_CARD_ENCRYPTION_KEY;
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('GIFT_CARD_ENCRYPTION_KEY is required in production');
    }
    console.warn('⚠️ GIFT_CARD_ENCRYPTION_KEY not set — using dev-only fallback');
    return 'dev-only-gift-card-key-change-me-32chars!!';
  }
  return key;
}

const ENCRYPTION_KEY = getEncryptionKey();

/**
 * Anti-fraud: gift-card payouts must be backed by real ad revenue.
 *
 * Tickets earned from spins, missions, referrals, streaks, and bonuses are
 * subsidized — they cost us money without generating any. A user who farms
 * those (e.g. invites + spin wheel) could cash out large gift-card value while
 * watching zero ads. We require that a configurable fraction of the tickets a
 * user has EVER spent on gift cards be backed by ad-watching.
 *
 * GIFT_CARD_MIN_AD_TICKET_RATIO: 0 disables the check; 0.5 means at least half
 * of all gift-card ticket spend (cumulative) must come from watching ads.
 */
const AD_TICKET_SOURCES = ['AD_WATCH', 'AD_WATCH_PREMIUM', 'AD_WATCH_SPONSORED'];
const GIFT_CARD_MIN_AD_TICKET_RATIO = Number(process.env.GIFT_CARD_MIN_AD_TICKET_RATIO ?? 0.5);

export default class GiftCardService {
  
  private static encrypt(text: string, salt: string, iv: string): string {
    const key = crypto.pbkdf2Sync(ENCRYPTION_KEY, salt, 100000, 32, 'sha256');
    const cipher = crypto.createCipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'));
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    return encrypted + ':' + authTag.toString('hex');
  }

  private static decrypt(encryptedText: string, salt: string, iv: string): string {
    const parts = encryptedText.split(':');
    const encrypted = parts[0];
    const authTag = parts[1];
    const key = crypto.pbkdf2Sync(ENCRYPTION_KEY, salt, 100000, 32, 'sha256');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(authTag, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  private static hash(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  static async getAllPackages() {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      orderBy: { value: 'asc' }
    });

    const packagesWithAvailability = await Promise.all(
      packages.map(async (pkg: any) => {
        const availableCount = await prisma.giftCard.count({
          where: { packageId: pkg.id, isUsed: false, expiresAt: { gt: new Date() } }
        });
        return { ...pkg, availableCount, isAvailable: availableCount > 0 };
      })
    );

    return packagesWithAvailability;
  }

  static async claimPackage(userId: string, packageId: string, ipAddress?: string, userAgent?: string, deviceId?: string) {
    try {
      const result = await prisma.$transaction(async (tx: any) => {
        const pkg = await tx.package.findUnique({ where: { id: packageId } });
        if (!pkg || !pkg.isActive) throw new Error('Package not available');

        const availableTickets = await tx.ticket.count({ where: { userId, usedForRedemption: false } });
        if (availableTickets < pkg.minTickets) {
          throw new Error('Insufficient tickets. Need ' + pkg.minTickets + ', have ' + availableTickets);
        }

        // Anti-fraud: require gift-card spend to be backed by ad-watching.
        if (GIFT_CARD_MIN_AD_TICKET_RATIO > 0) {
          const adEarnedTickets = await tx.ticket.count({
            where: { userId, source: { in: AD_TICKET_SOURCES } },
          });
          const spentAgg = await tx.claimedPackage.aggregate({
            where: { userId },
            _sum: { ticketsSpent: true },
          });
          const previouslySpent = spentAgg._sum.ticketsSpent || 0;
          const requiredAdBacking = Math.ceil((previouslySpent + pkg.minTickets) * GIFT_CARD_MIN_AD_TICKET_RATIO);

          if (adEarnedTickets < requiredAdBacking) {
            const adTicketsNeeded = requiredAdBacking - adEarnedTickets;
            throw new Error(
              `Watch more ads to unlock this reward. Gift cards must be backed by ad-watching: ` +
              `you have ${adEarnedTickets} ad-earned tickets but need ${requiredAdBacking} to claim ` +
              `(about ${adTicketsNeeded} more ads).`
            );
          }
        }

        const availableCard = await tx.giftCard.findFirst({
          where: { packageId, isUsed: false, expiresAt: { gt: new Date() } }
        });
        if (!availableCard) throw new Error('No gift cards available');

        const ticketsToUse = await tx.ticket.findMany({
          where: { userId, usedForRedemption: false },
          take: pkg.minTickets,
          orderBy: { createdAt: 'asc' }
        });

        await tx.ticket.updateMany({
          where: { id: { in: ticketsToUse.map((t: any) => t.id) } },
          data: { usedForRedemption: true }
        });

        await tx.giftCard.update({ where: { id: availableCard.id }, data: { isUsed: true } });

        const claimedPackage = await tx.claimedPackage.create({
          data: {
            userId, packageId, giftCardId: availableCard.id,
            ticketsSpent: pkg.minTickets, claimIP: ipAddress, userAgent, deviceId,
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          },
          include: { package: true, giftCard: true }
        });

        await tx.giftCardAuditLog.create({
          data: {
            giftCardId: availableCard.id, action: 'CLAIM', actorType: 'USER', actorId: userId,
            ipAddress, userAgent, deviceId,
            details: { packageId, packageName: pkg.packageName, ticketsSpent: pkg.minTickets },
            success: true
          }
        });

        return claimedPackage;
      });

      const code = this.decrypt(result.giftCard.encryptedCode, result.giftCard.salt, result.giftCard.iv);
      const pin = result.giftCard.encryptedPin ? this.decrypt(result.giftCard.encryptedPin, result.giftCard.salt, result.giftCard.iv) : null;
      const url = result.giftCard.encryptedUrl ? this.decrypt(result.giftCard.encryptedUrl, result.giftCard.salt, result.giftCard.iv) : null;

      // Note: Badge check moved to redeemGiftCard() to track cumulative totals

      return {
        success: true, claimedPackageId: result.id, package: result.package,
        giftCard: { code, pin, url }, claimedAt: result.claimedAt, expiresAt: result.expiresAt
      };
    } catch (error: any) {
      await prisma.giftCardAuditLog.create({
        data: {
          action: 'CLAIM', actorType: 'USER', actorId: userId, ipAddress, userAgent, deviceId,
          details: { packageId, error: error.message }, success: false, errorMessage: error.message
        }
      });
      throw error;
    }
  }

  static async getUserClaimedCards(userId: string) {
    const claims = await prisma.claimedPackage.findMany({
      where: { userId, expiresAt: { gt: new Date() }, giftCard: { redemption: null } },
      include: { package: true, giftCard: true },
      orderBy: { claimedAt: 'desc' }
    });

    return claims.map((claim: any) => {
      try {
        // Validate encrypted fields exist and are not empty
        if (!claim.giftCard.encryptedCode?.trim() || !claim.giftCard.salt?.trim() || !claim.giftCard.iv?.trim()) {
          console.error('❌ Missing or empty encryption fields for gift card:', {
            giftCardId: claim.giftCard.id,
            encryptedCode: claim.giftCard.encryptedCode ? `${claim.giftCard.encryptedCode.substring(0, 20)}...` : 'NULL',
            salt: claim.giftCard.salt ? `${claim.giftCard.salt.substring(0, 10)}...` : 'NULL',
            iv: claim.giftCard.iv ? `${claim.giftCard.iv.substring(0, 10)}...` : 'NULL'
          });
          throw new Error('Missing or empty encryption fields - gift card data corrupted');
        }

        const code = this.decrypt(claim.giftCard.encryptedCode, claim.giftCard.salt, claim.giftCard.iv);
        const pin = claim.giftCard.encryptedPin ? this.decrypt(claim.giftCard.encryptedPin, claim.giftCard.salt, claim.giftCard.iv) : null;
        const url = claim.giftCard.encryptedUrl ? this.decrypt(claim.giftCard.encryptedUrl, claim.giftCard.salt, claim.giftCard.iv) : null;
        return {
          id: claim.id, package: claim.package,
          giftCard: { id: claim.giftCard.id, code, pin, url },
          claimedAt: claim.claimedAt, expiresAt: claim.expiresAt
        };
      } catch (error) {
        console.error('❌ Error decrypting gift card for claim:', claim.id, error instanceof Error ? error.message : error);
        return {
          id: claim.id, package: claim.package,
          giftCard: { id: claim.giftCard.id, code: 'ERROR', pin: null, url: null },
          claimedAt: claim.claimedAt, expiresAt: claim.expiresAt
        };
      }
    });
  }

  static async redeemGiftCard(userId: string, giftCardId: string, ipAddress?: string, userAgent?: string, deviceId?: string) {
    const claim = await prisma.claimedPackage.findFirst({
      where: { userId, giftCardId },
      include: { giftCard: true, package: true }
    });
    if (!claim) throw new Error('Gift card not found');

    const existing = await prisma.redeemedGiftCard.findFirst({ where: { giftCardId } });
    if (existing) throw new Error('Already redeemed');

    const redemption = await prisma.redeemedGiftCard.create({
      data: { userId, giftCardId, redeemedIP: ipAddress, userAgent, deviceId }
    });

    await prisma.giftCardAuditLog.create({
      data: {
        giftCardId, action: 'REDEEM', actorType: 'USER', actorId: userId,
        ipAddress, userAgent, deviceId,
        details: { packageId: claim.packageId, packageName: claim.package.packageName },
        success: true
      }
    });

    // Check gift card badges based on cumulative total redeemed value
    try {
      const BadgeService = require('./badgeService').BadgeService;
      const unlockedBadges = await BadgeService.checkGiftCardBadge(userId);
      
      if (unlockedBadges.length > 0) {
        console.log(`🎉 User ${userId} unlocked gift card badges:`, unlockedBadges);
      }
    } catch (badgeError) {
      console.error('Error checking gift card badges:', badgeError);
      // Don't fail the request if badge check fails
    }

    return { success: true, redemptionId: redemption.id, redeemedAt: redemption.redeemedAt };
  }

  static async getUserRedemptionHistory(userId: string) {
    const redemptions = await prisma.redeemedGiftCard.findMany({
      where: { userId },
      include: { giftCard: { include: { package: true } } },
      orderBy: { redeemedAt: 'desc' }
    });
    return redemptions.map((r: any) => {
      const code = this.decrypt(r.giftCard.encryptedCode, r.giftCard.salt, r.giftCard.iv);
      const pin = r.giftCard.encryptedPin ? this.decrypt(r.giftCard.encryptedPin, r.giftCard.salt, r.giftCard.iv) : null;
      const url = r.giftCard.encryptedUrl ? this.decrypt(r.giftCard.encryptedUrl, r.giftCard.salt, r.giftCard.iv) : null;
      
      return {
        id: r.id,
        package: r.giftCard.package,
        giftCard: { code, pin, url },
        redeemedAt: r.redeemedAt
      };
    });
  }

  static async getUserTotalRedeemed(userId: string): Promise<number> {
    const redemptions = await prisma.redeemedGiftCard.findMany({
      where: { userId },
      include: { giftCard: { include: { package: true } } }
    });
    return redemptions.reduce((sum: number, r: any) => sum + r.giftCard.package.value, 0);
  }

  static async addGiftCards(packageId: string, cards: Array<{ code: string; pin?: string; url?: string }>, adminId: string, batchId?: string) {
    const pkg = await prisma.package.findUnique({ where: { id: packageId } });
    if (!pkg) throw new Error('Package not found');

    const created = [];
    for (const card of cards) {
      const salt = crypto.randomBytes(16).toString('hex');
      const iv = crypto.randomBytes(16).toString('hex');
      const encryptedCode = this.encrypt(card.code, salt, iv);
      const encryptedPin = card.pin ? this.encrypt(card.pin, salt, iv) : null;
      const encryptedUrl = card.url ? this.encrypt(card.url, salt, iv) : null;
      const codeHash = this.hash(card.code);
      const pinHash = card.pin ? this.hash(card.pin) : null;
      const urlHash = card.url ? this.hash(card.url) : null;

      const giftCard = await prisma.giftCard.create({
        data: {
          packageId, encryptedCode, encryptedPin, encryptedUrl,
          codeHash, pinHash, urlHash, salt, iv, isUsed: false,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          createdBy: adminId,
          batchId: batchId || crypto.randomBytes(8).toString('hex')
        }
      });

      await prisma.giftCardAuditLog.create({
        data: {
          giftCardId: giftCard.id, action: 'CREATE', actorType: 'ADMIN', actorId: adminId,
          details: { packageId, packageName: pkg.packageName, batchId: giftCard.batchId },
          success: true
        }
      });

      created.push(giftCard);
    }

    return { success: true, count: created.length, batchId: created[0]?.batchId, package: pkg };
  }

  static async getStatistics() {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      include: { _count: { select: { giftCards: true, claimedPackages: true } } },
      orderBy: { value: 'asc' }
    });

    return await Promise.all(packages.map(async (pkg: any) => {
      const availableCards = await prisma.giftCard.count({
        where: { packageId: pkg.id, isUsed: false, expiresAt: { gt: new Date() } }
      });
      const claimedCards = await prisma.giftCard.count({
        where: { packageId: pkg.id, isUsed: true, redemption: null }
      });
      const redeemedCards = await prisma.giftCard.count({
        where: { packageId: pkg.id, isUsed: true, redemption: { isNot: null } }
      });

      return {
        package: pkg, totalCards: pkg._count.giftCards,
        availableCards, claimedCards, redeemedCards, totalClaimed: pkg._count.claimedPackages
      };
    }));
  }
}
