import { Request, Response } from 'express';
import GiftCardService from '../../services/giftCardService';

export class GiftCardController {
  /**
   * GET /api/gift-cards/claimed
   * Get user's claimed (unredeemed) gift cards
   */
  static async getUserClaimedCards(req: any, res: Response) {
    try {
      const userId = req.user.userId;
      const cards = await GiftCardService.getUserClaimedCards(userId);
      
      res.json({
        success: true,
        cards
      });
    } catch (error: any) {
      console.error('Error fetching claimed cards:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch claimed cards'
      });
    }
  }

  /**
   * POST /api/gift-cards/:giftCardId/redeem
   * Redeem a gift card (mark as used)
   */
  static async redeemGiftCard(req: any, res: Response) {
    try {
      const { giftCardId } = req.params;
      const userId = req.user.userId;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('user-agent');
      const deviceId = req.body.deviceId;

      const result = await GiftCardService.redeemGiftCard(
        userId,
        giftCardId,
        ipAddress,
        userAgent,
        deviceId
      );

      res.json(result);
    } catch (error: any) {
      console.error('Error redeeming gift card:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to redeem gift card'
      });
    }
  }

  /**
   * GET /api/gift-cards/history
   * Get user's redemption history
   */
  static async getRedemptionHistory(req: any, res: Response) {
    try {
      const userId = req.user.userId;
      const history = await GiftCardService.getUserRedemptionHistory(userId);
      
      res.json({
        success: true,
        history
      });
    } catch (error: any) {
      console.error('Error fetching redemption history:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch redemption history'
      });
    }
  }

  /**
   * GET /api/gift-cards/stats (ADMIN)
   * Get gift card statistics
   */
  static async getStatistics(req: any, res: Response) {
    try {
      const stats = await GiftCardService.getStatistics();
      
      res.json({
        success: true,
        stats
      });
    } catch (error: any) {
      console.error('Error fetching statistics:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch statistics'
      });
    }
  }

  /**
   * POST /api/gift-cards/admin/add (ADMIN)
   * Add gift cards to a package
   */
  static async addGiftCards(req: any, res: Response) {
    try {
      const { packageId, cards, batchId } = req.body;
      const adminId = req.admin?.adminId ?? req.admin?.userId ?? 'unknown-admin';

      if (!packageId || !cards || !Array.isArray(cards) || cards.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request. Provide packageId and cards array'
        });
      }

      const result = await GiftCardService.addGiftCards(
        packageId,
        cards,
        adminId,
        batchId
      );

      res.json(result);
    } catch (error: any) {
      console.error('Error adding gift cards:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to add gift cards'
      });
    }
  }
}
