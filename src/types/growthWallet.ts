export interface GrowthRates {
  originatorBps: number; eventBps: number; referrerBps: number;
  preferredMultiplierBps: number; exclusiveMultiplierBps: number;
  exchangePoints: number; exchangeCreditCents: number; creditRequestCents: number;
  homepagePoints: number; pushPoints: number; cashlessPoints: number; featuredPoints: number; supplierPoints: number;
  manualSettlementsEnabled: boolean;
  levels: GrowthTier[];
      originDays: number;
      referralDays: number;
      beforeEventDays: number;
      afterEventDays: number;
      poolBps: number;
      poolCapCents: number;
      acquisitionPoints: number;
      activationPoints: number;
      dormancyDays: number;
      repeatEventPoints: number;
}

export type GrowthAsset =
  | "points"
  | `${"marketing" | "cashless" | "supplier" | "ticket-fee"}:${"SZL" | "ZAR"}`;
export interface GrowthAssetBalance {
  asset: GrowthAsset;
  pending: number;
  available: number;
  reserved: number;
  redeemed: number;
  debt: number;
}
export interface GrowthTier {
  name: string;
  tickets: number;
  multiplierBps: number;
  marketingCreditCents: number;
  cashlessDiscountBps: number;
}
export type GrowthKind =
  "award" | "clear" | "reversal" | "reserve" | "release" | "fulfil";
export interface GrowthOffer {
  id: string;
  name: string;
  category: string;
  asset: GrowthAsset;
  amount: number;
  delivery: "review" | "credit";
  creditAsset?: GrowthAsset;
  creditCents?: number;
  description: string;
}
export interface GrowthRequest {
  id: string;
  offerName: string;
  eventName: string;
  asset: GrowthAsset;
  amount: number;
  status: "reserved" | "cancelled" | "fulfilled";
  createdAt: string;
  completedAt?: string;
  completionReference?: string;
}
export interface GrowthWalletData {
  reportingTimeZone: string | null;
  policy: {
    key: string;
    startsAt: string;
    pointsPerTicket: number;
    holdSeconds: number;
    environment: string;
    paused: boolean;
    ticketStartsAt: string;
    terms: GrowthRates;
    active: boolean;
    currencyCreditsEnabled: boolean;
    acquisitionEnabled: boolean;
    tierMultipliersEnabled: boolean;
  };
  balance: {
    pending: number;
    available: number;
    reserved: number;
    redeemed: number;
    debt: number;
  };
  stats: {
    grossPoints: number;
    netPoints: number;
    reversedPoints: number;
    qualifyingTickets: number;
    qualifyingSales: number;
    registeredCustomers: number;
    guestSales: number;
    lastProcessedAt: string | null;
  };
  months: Array<{ month: string; points: number; tickets: number }> | null;
  spendByCurrency: Array<{ currency: "SZL" | "ZAR"; cents: number }>;
  nextClearAt: string | null;
  catalogue: GrowthOffer[];
  events: Array<{ id: string; name: string; currency: "SZL" | "ZAR" }>;
  credits: GrowthAssetBalance[];
  hasDebt: boolean;
  contributionSources: Array<{
    category: string;
    asset: GrowthAsset;
    gross: number;
    net: number;
    introducedNet: number;
  }>;
  links: Array<{
    id: string;
    code: string;
    eventId: string;
    name: string;
    active: boolean;
    url: string;
  }>;
  introducedUsers: number;
  audience: {
    usersInfluenced: number;
    roleTransactions: Array<{ role: string; count: number }>;
    cohortMinimum: number;
    spendDetailVisible: boolean;
  };
  level: {
    tickets: number;
    current: string;
    multiplierBps: number;
    earnedMultiplierBps: number;
    next: string | null;
    nextTickets: number | null;
    progress: number;
    benefits: GrowthTier;
    tiers: GrowthTier[];
  };
  partnerships: Array<{
    _id: string;
    kind: "preferred" | "exclusive";
    status: "submitted" | "approved" | "declined";
    note: string;
  }>;
  redemptions: GrowthRequest[];
  redemptionCount: number;
  processing: {
    failedSales: number;
    hasMoreToSync: boolean;
    issues: Array<{ saleId: string; message: string; attempts: number }>;
  };
}
export interface GrowthActivityParams {
  timeZone?: string;
  source?: "users" | "tickets" | "accommodation" | "transport" | "experiences" | "services" | "bonuses" | "reversals" | "redeemed";
  sort?: "newest" | "oldest" | "highest" | "lowest";
  page?: number;
  limit?: number;
  kind?: GrowthKind;
  status?: string;
  asset?: GrowthAsset;
  search?: string;
  from?: string;
  to?: string;
}
export interface GrowthActivityEntry {
  source: string;
  id: string;
  kind: GrowthKind;
  status: "pending" | "cleared" | "reserved" | "redeemed" | "reversed" | "released";
  amount: number;
  asset: GrowthAsset;
  roles?: string[];
  sourceKey?: string;
  postings: Array<{ account: string; delta: number }>;
  saleRef?: string;
  eventName: string;
  note: string;
  createdAt: string;
}
export interface GrowthActivityData {
  timeZone: string;
  entries: GrowthActivityEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface GrowthAudienceReport {
  uniqueAudience?: number;
  unidentifiedSpending?: Array<{currency: string; cents: number; count: number}> | null;
  attribution?: {roles: Array<{role: string; count: number}>; links: Array<{id: string; name: string; active: boolean; eventId: string; introduced: number | null; touches: number | null}>; page: number; hasMore: boolean};
  currency: "SZL" | "ZAR";
  timeZone: string;
  asOf: string;
  activeSince: string;
  activeAudience: number;
  introducedUsers: number;
  newThisMonth: number;
  newLastMonth: number;
  cohortMinimum: number;
  spendDetailVisible: boolean;
  rewardAssets: Array<{asset: GrowthAsset; amount: number}>;
  spending: Array<{month: string; currency: string; category: string; cents: number; count: number}> | null;
}

export interface GrowthReportingPreferences { currency: "SZL" | "ZAR"; timeZone: string }

export interface GrowthSearchEvent {
  _id: string;
  eventId?: string;
  name: string;
  vendorId: { _id: string; businessName: string } | null;
  posterUrl?: string;
  eventDate: string;
  venue: string;
  status: string;
  currency: string;
}

export interface GrowthEventRedemptions {
  timeZone: string;
  availableBalance: null;
  requests: Array<{id: string; organizer: {id: string; name: string | null}; offerName: string; asset: GrowthAsset; amount: number; status: "reserved" | "fulfilled" | "cancelled"; createdAt: string; completedAt?: string; completionReference?: string}>;
  total: number;
  page: number;
  limit: number;
  totals: Array<{status: string; asset: GrowthAsset; count: number; amount: number}>;
}

export interface GrowthEventSummary {
  timeZone: string;
  balances: Array<{asset: GrowthAsset; pending: number; available: number; reserved: number; redeemed: number; debt: number}> | null;
  totals: Array<{asset: GrowthAsset; gross: number; net: number; pending: number; reversed: number; thisMonth: number}>;
  sources: Array<{category: string; asset: GrowthAsset; net: number}>;
  months: Array<{month: string; asset: GrowthAsset; net: number}>;
}
