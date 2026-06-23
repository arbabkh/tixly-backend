import { prisma } from '../../lib/prisma';
import {
  DEFAULT_ECONOMICS,
  EconomicsConfig,
  VINTY_PACKAGE_LADDER,
  DEPRECATED_PACKAGE_NAMES,
  getEconomicsSummary,
} from '../../config/economics';

const SETTING_KEYS = {
  ecpmUsd: 'economics.ecpm_usd',
  targetMargin: 'economics.target_margin',
  bonusTicketOverhead: 'economics.bonus_overhead',
  ticketsPerPremiumAd: 'economics.tickets_per_premium_ad',
  ticketsPerSponsoredAd: 'economics.tickets_per_sponsored_ad',
} as const;

async function loadEconomicsFromSettings(): Promise<EconomicsConfig> {
  const settings = await prisma.setting.findMany({
    where: { key: { in: Object.values(SETTING_KEYS) } },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return {
    ecpmUsd: parseFloat(map[SETTING_KEYS.ecpmUsd] ?? String(DEFAULT_ECONOMICS.ecpmUsd)),
    targetMargin: parseFloat(map[SETTING_KEYS.targetMargin] ?? String(DEFAULT_ECONOMICS.targetMargin)),
    bonusTicketOverhead: parseFloat(
      map[SETTING_KEYS.bonusTicketOverhead] ?? String(DEFAULT_ECONOMICS.bonusTicketOverhead)
    ),
    ticketsPerStandardAd: DEFAULT_ECONOMICS.ticketsPerStandardAd,
    ticketsPerPremiumAd: parseInt(
      map[SETTING_KEYS.ticketsPerPremiumAd] ?? String(DEFAULT_ECONOMICS.ticketsPerPremiumAd),
      10
    ),
    ticketsPerSponsoredAd: parseInt(
      map[SETTING_KEYS.ticketsPerSponsoredAd] ?? String(DEFAULT_ECONOMICS.ticketsPerSponsoredAd),
      10
    ),
  };
}

export const getEconomics = async (_req, res) => {
  try {
    const config = await loadEconomicsFromSettings();
    res.json(getEconomicsSummary(config));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load economics' });
  }
};

export const updateEconomics = async (req, res) => {
  try {
    const { ecpmUsd, targetMargin, bonusTicketOverhead, ticketsPerPremiumAd, ticketsPerSponsoredAd, applyToPackages } =
      req.body;

    const upserts: { key: string; value: string }[] = [];
    if (ecpmUsd != null) upserts.push({ key: SETTING_KEYS.ecpmUsd, value: String(ecpmUsd) });
    if (targetMargin != null) upserts.push({ key: SETTING_KEYS.targetMargin, value: String(targetMargin) });
    if (bonusTicketOverhead != null) {
      upserts.push({ key: SETTING_KEYS.bonusTicketOverhead, value: String(bonusTicketOverhead) });
    }
    if (ticketsPerPremiumAd != null) {
      upserts.push({ key: SETTING_KEYS.ticketsPerPremiumAd, value: String(ticketsPerPremiumAd) });
    }
    if (ticketsPerSponsoredAd != null) {
      upserts.push({ key: SETTING_KEYS.ticketsPerSponsoredAd, value: String(ticketsPerSponsoredAd) });
    }

    for (const row of upserts) {
      await prisma.setting.upsert({
        where: { key: row.key },
        create: row,
        update: { value: row.value },
      });
    }

    const config = await loadEconomicsFromSettings();
    const summary = getEconomicsSummary(config);

    if (applyToPackages) {
      for (const tier of VINTY_PACKAGE_LADDER) {
        await prisma.package.upsert({
          where: { packageName: tier.packageName },
          create: {
            packageName: tier.packageName,
            value: tier.valueUsd,
            minTickets: tier.minTickets,
            description: tier.description,
            isActive: true,
          },
          update: {
            value: tier.valueUsd,
            minTickets: tier.minTickets,
            description: tier.description,
            isActive: true,
          },
        });
      }
      for (const name of DEPRECATED_PACKAGE_NAMES) {
        await prisma.package.updateMany({
          where: { packageName: name },
          data: { isActive: false },
        });
      }
    }

    res.json({
      success: true,
      summary,
      packagesUpdated: !!applyToPackages,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update economics' });
  }
};

export { loadEconomicsFromSettings };
