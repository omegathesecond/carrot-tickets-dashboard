export type GrowthKind =
  'award' | 'clear' | 'reversal' | 'reserve' | 'release' | 'fulfil';
export interface GrowthOffer {
  id: string;
  name: string;
  category: string;
  points: number;
  description: string;
}
export interface GrowthRequest {
  id: string;
  offerName: string;
  eventName: string;
  points: number;
  status: 'reserved' | 'cancelled' | 'fulfilled';
  createdAt: string;
  completedAt?: string;
  completionReference?: string;
}
export interface GrowthWalletData {
  policy: {
    key: string;
    startsAt: string;
    pointsPerTicket: number;
    holdSeconds: number;
    environment: string;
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
  months: Array<{ month: string; points: number; tickets: number }>;
  spendByCurrency: Array<{ currency: 'SZL' | 'ZAR'; cents: number }>;
  nextClearAt: string | null;
  catalogue: GrowthOffer[];
  events: Array<{ id: string; name: string }>;
  redemptions: GrowthRequest[];
  redemptionCount: number;
  processing: {
    failedSales: number;
    hasMoreToSync: boolean;
    issues: Array<{ saleId: string; message: string; attempts: number }>;
  };
}
export interface GrowthActivityParams {
  page?: number;
  limit?: number;
  kind?: GrowthKind;
  search?: string;
  from?: string;
  to?: string;
}
export interface GrowthActivityEntry {
  id: string;
  kind: GrowthKind;
  points: number;
  postings: Array<{ account: string; delta: number }>;
  saleRef?: string;
  eventName: string;
  note: string;
  createdAt: string;
}
export interface GrowthActivityData {
  entries: GrowthActivityEntry[];
  total: number;
  page: number;
  limit: number;
}
