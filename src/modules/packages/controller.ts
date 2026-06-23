import { Request, Response } from 'express';
import GiftCardService from '../../services/giftCardService';
import { VINTY_PACKAGE_LADDER } from '../../config/economics';

const tierMeta = Object.fromEntries(
  VINTY_PACKAGE_LADDER.map((t) => [
    t.packageName,
    { isFirstReward: !!t.isFirstReward, policy: t.policy, sortOrder: t.sortOrder },
  ])
);

export class PackageController {
  /**
   * GET /api/packages
   * Get all active packages
   */
  static async getAllPackages(req: Request, res: Response) {
    try {
      const packages = await GiftCardService.getAllPackages();
      const enriched = packages
        .map((pkg: any) => ({
          ...pkg,
          ...(tierMeta[pkg.packageName] ?? {}),
        }))
        .sort((a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

      res.json({
        success: true,
        packages: enriched,
      });
    } catch (error: any) {
      console.error('Error fetching packages:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch packages'
      });
    }
  }

  /**
   * POST /api/packages/:packageId/claim
   * Claim a package (user spends tickets)
   */
  static async claimPackage(req: any, res: Response) {
    try {
      const { packageId } = req.params;
      const userId = req.user.userId;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('user-agent');
      const deviceId = req.body.deviceId;

      const result = await GiftCardService.claimPackage(
        userId,
        packageId,
        ipAddress,
        userAgent,
        deviceId
      );

      res.json(result);
    } catch (error: any) {
      console.error('Error claiming package:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to claim package'
      });
    }
  }
}
