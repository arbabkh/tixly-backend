import { AdRewardService, AdRewardError } from '../../services/adRewardService';
import { prisma } from '../../lib/prisma';

export const getAdMissions = async (req, res) => {
  const userId = req.user.userId;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [missions, claimedRewards, adViewsToday] = await Promise.all([
      prisma.adMission.findMany({ orderBy: { viewsRequired: 'asc' } }),
      prisma.adBonusReward.findMany({
        where: { userId, createdAt: { gte: today } },
      }),
      prisma.adView.count({
        where: { userId, watchedAt: { gte: today } },
      }),
    ]);

    const claimedMilestones = claimedRewards.map((r) => r.milestone);

    const enriched = missions.map((m) => {
      const isCompleted = adViewsToday >= m.viewsRequired;
      const isClaimed = claimedMilestones.includes(m.viewsRequired);

      return {
        id: m.id,
        requiredViews: m.viewsRequired,
        reward: m.rewardTickets,
        currentViews: adViewsToday,
        isCompleted,
        isClaimed,
        canClaim: isCompleted && !isClaimed,
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch ad missions' });
  }
};

/** POST /api/ads/missions/:milestoneViews/claim */
export const claimAdMilestone = async (req, res) => {
  const userId = req.user.userId;
  const milestoneViews = parseInt(req.params.milestoneViews, 10);

  if (Number.isNaN(milestoneViews)) {
    return res.status(400).json({ error: 'Invalid milestone' });
  }

  try {
    const result = await AdRewardService.claimAdMilestone(userId, milestoneViews);
    res.json(result);
  } catch (err: unknown) {
    if (err instanceof AdRewardError) {
      return res.status(err.statusCode).json({ error: err.message, ...err.extra });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to claim milestone' });
  }
};
