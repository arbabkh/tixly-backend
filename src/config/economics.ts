/**
 * Vinty reward economics — ties ad revenue (eCPM) to gift-card ticket costs.
 *
 * Package ladder uses two policies:
 * - acquisition: user-friendly (subsidized) — $3–$10
 * - standard: stricter — $25+
 *
 * Pure break-even formula is available via ticketsRequiredForGiftCard() for admin tooling.
 */

export type AdType = 'STANDARD' | 'PREMIUM' | 'SPONSORED';
export type PackageTierPolicy = 'acquisition' | 'standard';

export interface PackageTierDefinition {
  packageName: string;
  valueUsd: number;
  minTickets: number;
  policy: PackageTierPolicy;
  description: string;
  /** Show as recommended first reward in app */
  isFirstReward?: boolean;
  sortOrder: number;
}

/** Active storefront ladder (GoGift supports $1–$1000). */
export const VINTY_PACKAGE_LADDER: PackageTierDefinition[] = [
  {
    packageName: '$3',
    valueUsd: 3,
    minTickets: 350,
    policy: 'acquisition',
    description: '$3 Gift Card — your first reward',
    isFirstReward: true,
    sortOrder: 1,
  },
  {
    packageName: '$5',
    valueUsd: 5,
    minTickets: 550,
    policy: 'acquisition',
    description: '$5 Gift Card',
    sortOrder: 2,
  },
  {
    packageName: '$10',
    valueUsd: 10,
    minTickets: 1000,
    policy: 'acquisition',
    description: '$10 Gift Card',
    sortOrder: 3,
  },
  {
    packageName: '$25',
    valueUsd: 25,
    minTickets: 2200,
    policy: 'standard',
    description: '$25 Gift Card',
    sortOrder: 4,
  },
  {
    packageName: '$50',
    valueUsd: 50,
    minTickets: 5500,
    policy: 'standard',
    description: '$50 Gift Card',
    sortOrder: 5,
  },
  {
    packageName: '$100',
    valueUsd: 100,
    minTickets: 12000,
    policy: 'standard',
    description: '$100 Gift Card',
    sortOrder: 6,
  },
];

/** Legacy tiers — deactivated when seeding (replaced by ladder). */
export const DEPRECATED_PACKAGE_NAMES = ['$20'];

export interface EconomicsConfig {
  ecpmUsd: number;
  targetMargin: number;
  bonusTicketOverhead: number;
  ticketsPerStandardAd: number;
  ticketsPerPremiumAd: number;
  ticketsPerSponsoredAd: number;
}

export const DEFAULT_ECONOMICS: EconomicsConfig = {
  ecpmUsd: 4.39,
  targetMargin: 0.25,
  bonusTicketOverhead: 0.1,
  ticketsPerStandardAd: 1,
  ticketsPerPremiumAd: 5,
  ticketsPerSponsoredAd: 10,
};

export function revenuePerImpression(ecpmUsd: number): number {
  return ecpmUsd / 1000;
}

/** Break-even ticket count from eCPM only (admin reference). */
export function ticketsRequiredForGiftCard(
  giftCardUsd: number,
  config: EconomicsConfig = DEFAULT_ECONOMICS
): number {
  const revPerImp = revenuePerImpression(config.ecpmUsd);
  const requiredRevenue =
    giftCardUsd * (1 + config.targetMargin) * (1 + config.bonusTicketOverhead);
  return Math.ceil(requiredRevenue / revPerImp / config.ticketsPerStandardAd);
}

export function buildPackageTicketMap(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const tier of VINTY_PACKAGE_LADDER) {
    map[tier.packageName] = tier.minTickets;
  }
  return map;
}

export function getEconomicsSummary(config: EconomicsConfig = DEFAULT_ECONOMICS) {
  const revPerImp = revenuePerImpression(config.ecpmUsd);
  const packages = VINTY_PACKAGE_LADDER.map((tier) => {
    const breakEvenTickets = ticketsRequiredForGiftCard(tier.valueUsd, config);
    const estAdRevenue = tier.minTickets * revPerImp * config.ticketsPerStandardAd;
    return {
      packageName: tier.packageName,
      valueUsd: tier.valueUsd,
      minTickets: tier.minTickets,
      policy: tier.policy,
      isFirstReward: tier.isFirstReward ?? false,
      breakEvenTickets,
      estimatedAdRevenueUsd: Number(estAdRevenue.toFixed(2)),
      estimatedMarginUsd: Number((estAdRevenue - tier.valueUsd).toFixed(2)),
      estimatedDaysAt15AdsPerDay: Math.ceil(tier.minTickets / 15),
      estimatedDaysAt200AdsPerDay: Math.ceil(tier.minTickets / 200),
    };
  });

  return {
    config,
    revenuePerImpressionUsd: revPerImp,
    packages,
    premiumAdNote: `Premium ads award ${config.ticketsPerPremiumAd} tickets/view; sponsored: ${config.ticketsPerSponsoredAd}.`,
  };
}

export function getNextPackageForTickets(
  availableTickets: number
): { packageName: string; valueUsd: number; minTickets: number; ticketsRemaining: number } | null {
  const next = VINTY_PACKAGE_LADDER.find((t) => t.minTickets > availableTickets);
  if (!next) return null;
  return {
    packageName: next.packageName,
    valueUsd: next.valueUsd,
    minTickets: next.minTickets,
    ticketsRemaining: next.minTickets - availableTickets,
  };
}

export function ticketsForAdType(adType: AdType, config: EconomicsConfig = DEFAULT_ECONOMICS): number {
  switch (adType) {
    case 'PREMIUM':
      return config.ticketsPerPremiumAd;
    case 'SPONSORED':
      return config.ticketsPerSponsoredAd;
    default:
      return config.ticketsPerStandardAd;
  }
}

export const AD_LIMITS = {
  STANDARD: { cooldownSeconds: 10, dailyCap: 200 },
  PREMIUM: { cooldownSeconds: 30, dailyCap: 30 },
  SPONSORED: { cooldownSeconds: 60, dailyCap: 20 },
} as const;
