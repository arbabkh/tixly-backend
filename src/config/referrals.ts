/** Referral / invite anti-fraud and reward config */
export const REFERRAL_CONFIG = {
  /** Tickets for new user when they apply a valid code (immediate) */
  refereeSignupTickets: 10,
  /** Tickets for referrer after referee qualifies */
  referrerRewardTickets: 25,
  /** Referee must watch this many ads before referrer is paid */
  refereeMinAdsToQualify: 5,
  /** Only accounts newer than this can apply an invite code */
  maxAccountAgeHoursToApply: 72,
  /** Cap sybil farms per referrer per calendar day */
  maxReferralsPerReferrerPerDay: 15,
} as const;
