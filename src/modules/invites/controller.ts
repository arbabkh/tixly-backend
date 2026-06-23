import { Request, Response } from 'express';
import { InviteService } from './service';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
  };
}

/**
 * Generate a new invite code for the authenticated user
 * POST /api/invites/generate-code
 */
export const generateInviteCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await InviteService.generateInviteCode(userId);

    return res.json({
      success: true,
      code: result.code,
      createdAt: result.createdAt,
      expiresAt: result.expiresAt,
      usageCount: result.usageCount,
    });
  } catch (error) {
    console.error('Error generating invite code:', error);
    return res.status(500).json({
      error: 'Failed to generate invite code',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get the authenticated user's invite code
 * GET /api/invites/my-code
 */
export const getMyInviteCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await InviteService.getUserInviteCode(userId);

    if (!result) {
      // Generate a new one if doesn't exist
      const newCode = await InviteService.generateInviteCode(userId);
      return res.json({
        success: true,
        code: newCode.code,
        createdAt: newCode.createdAt,
        expiresAt: newCode.expiresAt,
        usageCount: newCode.usageCount,
      });
    }

    return res.json({
      success: true,
      code: result.code,
      createdAt: result.createdAt,
      expiresAt: result.expiresAt,
      usageCount: result.usageCount,
    });
  } catch (error) {
    console.error('Error getting invite code:', error);
    return res.status(500).json({
      error: 'Failed to get invite code',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get referral statistics for the authenticated user
 * GET /api/invites/stats
 */
export const getReferralStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const stats = await InviteService.getReferralStats(userId);

    return res.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    console.error('Error getting referral stats:', error);
    return res.status(500).json({
      error: 'Failed to get referral stats',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get list of referrals for the authenticated user
 * GET /api/invites/referrals
 */
export const getReferralList = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const referrals = await InviteService.getReferralList(userId);

    return res.json({
      success: true,
      referrals,
      count: referrals.length,
    });
  } catch (error) {
    console.error('Error getting referral list:', error);
    return res.status(500).json({
      error: 'Failed to get referral list',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Apply an invite code to the authenticated user's account (after signup)
 * POST /api/invites/apply-code
 */
export const applyInviteCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { inviteCode } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!inviteCode) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    const result = await InviteService.handleReferralSignup(inviteCode, userId);

    return res.json({
      success: true,
      message:
        result.status === 'COMPLETED'
          ? 'Invite code applied. Referral complete!'
          : `Invite applied! You received ${result.refereeTicketsAwarded} tickets. Your friend earns their bonus after you watch ${result.qualifiesAfterAds} ads.`,
      refereeTicketsAwarded: result.refereeTicketsAwarded,
      referrerTicketsAwarded: result.referrerTicketsAwarded,
      status: result.status,
      qualifiesAfterAds: result.qualifiesAfterAds,
    });
  } catch (error) {
    console.error('Error applying invite code:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Return 400 for validation errors, 500 for server errors
    const statusCode = errorMessage.includes('already') ||
                       errorMessage.includes('not found') ||
                       errorMessage.includes('expired') ||
                       errorMessage.includes('Invalid') ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      error: 'Failed to apply invite code',
      message: errorMessage,
    });
  }
};

/**
 * Validate an invite code (public endpoint)
 * GET /api/invites/validate/:code
 */
export const validateInviteCode = async (req: Request, res: Response) => {
  try {
    const { code } = req.params;

    if (!code) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    const validation = await InviteService.validateInviteCodeByString(code);

    if (!validation.valid) {
      return res.json({
        success: false,
        valid: false,
        message: validation.message,
      });
    }

    return res.json({
      success: true,
      valid: true,
      code: validation.code,
    });
  } catch (error) {
    console.error('Error validating invite code:', error);
    return res.status(500).json({
      error: 'Failed to validate invite code',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export default {
  generateInviteCode,
  getMyInviteCode,
  getReferralStats,
  getReferralList,
  applyInviteCode,
  validateInviteCode,
};

