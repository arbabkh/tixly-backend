import { AdRewardService, AdRewardError } from '../../services/adRewardService';
import { prisma } from '../../lib/prisma';

/** @deprecated Use POST /api/user/ad-view — kept for backward compatibility with same guards */
export const watchAd = async (req, res) => {
  const userId = req.user.userId;
  const adType = (req.body?.adType === 'PREMIUM' || req.body?.adType === 'SPONSORED')
    ? req.body.adType
    : 'STANDARD';

  try {
    const result = await AdRewardService.processAdWatch(userId, adType);
    return res.json({
      message: 'Ad watched, ticket awarded.',
      deprecated: true,
      useEndpoint: 'POST /api/user/ad-view',
      ...result,
    });
  } catch (err: unknown) {
    if (err instanceof AdRewardError) {
      return res.status(err.statusCode).json({ error: err.message, ...err.extra });
    }
    console.error('Error watching ad:', err);
    res.status(500).json({ error: 'Failed to process ad watch' });
  }
};

export const getTickets = async (req, res) => {
  const userId = req.user.userId;

  const tickets = await prisma.ticket.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  res.json(tickets);
};
