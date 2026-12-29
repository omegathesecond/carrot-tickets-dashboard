import type {RegistrationForm,RegistrationInput} from '@/registration/form';
export type CashlessFee = { type: 'fixed' | 'percentage'; value: number } | { type: 'tiered'; tiers: Array<{ min: number; max: number | null; fee: number }> };
import type { DeskTopupMethod, DeskTopupTotals } from '@/lib/deskPaymentMethod';
export * from './reseller';
import type { EventCategory } from '@/constants/eventCategories';
import type { Currency } from '@/lib/currency';
export type { EventCategory };

/**
 * Every payment method the API can return — mirrors PaymentMethod in the api's
 * ticket.interface.ts. Kept as one exported union rather than repeated inline:
 * the old three-value inline union claimed card, DeltaPay and Yoco could not
 * occur, which is how a `method === 'keshless_wallet' ? 'Wallet' : 'Cash'`
 * label typechecked while mislabelling live card revenue as cash.
 */
export type PaymentMethodValue =
  | 'cash'
  | 'pos_payment'
  | 'keshless_wallet'
  | 'mtn_momo'
  | 'peach_card'
  | 'deltapay'
  | 'yoco'
  | 'yebopay';

// Authentication Types
export interface LoginCredentials {
  identifier: string; // email or phone
  password: string;
}

export interface RegisterData {
  businessName: string;
  email?: string;
  phoneNumber?: string;
  password: string;
  businessType?: string;
  code: string; // 6-digit code from signup step 1 (register/request-otp)
}

// Signup step 1: which contact channel to send the verification code to.
export interface RegistrationOtpRequest {
  email?: string;
  phoneNumber?: string;
}

// Signup step 1 echoes where the code went so the UI can say
// "We texted your phone" / "Check your email" (same shape as reset).
export interface RegistrationOtpResponse {
  channel: 'sms' | 'email';
  identifier: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

// Step 1 of organizer password reset echoes where the code was sent so the UI
// can say "We texted your phone" / "Check your email".
export interface ForgotPasswordResponse {
  channel: 'sms' | 'email';
  identifier: string;
}

export interface ResetPasswordData {
  identifier: string;
  code: string;
  newPassword: string;
}

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

export interface AuthUser {
  vendorId?: string;
  _id: string;
  email?: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  businessName: string;
  // Raw role from the API (e.g. 'tickets_owner', 'tickets_sales'); kept as a
  // string so we don't have to enumerate every TicketsRole on the client.
  role: string;
  isActive: boolean;
  createdAt: string;
  verificationStatus?: VerificationStatus;
  isVerified?: boolean;
  // Account capabilities — used to show/hide nav tabs for restricted accounts
  // (e.g. a sales-only reseller). Full vendor accounts get every permission.
  permissions?: string[];
  userType?: 'vendor' | 'sub-user';
  // True for Carrot platform admins, who approve events and see every
  // vendor's sales/scans. Set from the API's getMe/login payload.
  isSuperAdmin?: boolean;
  operatorType?: 'events' | 'transport' | 'both' | 'services';
}

export interface PaymentMethodSettings {
  keshlessWalletEnabled: boolean;
  mtnMomoEnabled: boolean;
  cashEnabled: boolean;
  peachCardEnabled: boolean;
  deltapayEnabled: boolean;
  yocoEnabled: boolean;
  yebopayEnabled: boolean;
  defaultResellerCommissionPercent: number;
  platformFeePercent: number;
  // Buyer-paid FLAT service fee (E) per online method (added on top at checkout).
  keshlessServiceFee: number;
  momoServiceFee: number;
  cardServiceFee: number;
  deltapayServiceFee: number;
  yocoServiceFee: number;
  yebopayServiceFee: number;
}

// Event Types
export interface Event {
  registrationForm?: RegistrationForm;
  _id: string;
  eventId: string;
  vendorId: string;
  name: string;
  description?: string;
  venue: string;
  eventLocation?: { lat: number; lng: number } | null;
  // Organizer-set category — see constants/eventCategories. Always present
  // on events created after the 16-category rollout; legacy events read
  // through the API's own fallback.
  category: EventCategory;
  eventDate: string; // For single-day: event date. For multi-day: start date
  startTime: string; // For single-day: start time on eventDate. For multi-day: start datetime
  endTime: string; // For single-day: end time on eventDate. For multi-day: end datetime
  isMultiDay?: boolean;
  capacity: number;
  ticketTypes: TicketType[];
  totalTicketsSold: number;
  totalRevenue: number;
  // Live, wristband/tag-batch-excluded figures — totalTicketsSold /
  // ticketTypes[].sold are persisted counters that include those, which
  // makes the event page look inflated against what was actually collected.
  salesSummary?: {
    ticketsSold: number;
    tagsPrinted: number;
    cashSales: number;
  };
  // Media & Images
  posterUrl?: string;
  thumbnailUrl?: string;
  galleryImages?: string[];
  qrCodeUrl?: string;
  status: 'draft' | 'pending_approval' | 'published' | 'ongoing' | 'cancelled' | 'completed';
  cancellationReason?: string;
  // NFC closed-loop cashless event: attendees carry funded wristbands, vendors
  // charge them, cashiers top up + cash out. Gates the organizer Cashless tab.
  purchaseCharge?: CashlessFee | null;
  withdrawalFee?: CashlessFee | null;
  tagWithdrawalsEnabled?: boolean;
  cashless?: boolean;
  // Organizer's standing ask for cashless — an organizer may not set the flag
  // themselves (the API 403s), so they request and an admin grants.
  cashlessRequestedAt?: string | null;
  cashlessRequestNote?: string | null;
  publishedAt?: string;
  // Attendance Status feature inputs (see the Attendance tab on the event details page). Absent
  // means the artist/outfit-theme questions they gate are skipped
  // entirely — nothing is fabricated when an organizer hasn't supplied this.
  lineup?: string[];
  outfitThemeOptions?: string[];
  createdAt: string;
  updatedAt: string;
  // Who sells the tickets: 'carrot' (default, existing checkout) or
  // 'external' (organizer sells on their own site; the API refuses to
  // process a sale for these events). Absent on legacy events == 'carrot'.
  ticketing?: 'carrot' | 'external';
  // Required when ticketing === 'external' — an absolute https:// URL buyers
  // are sent to instead of Carrot checkout.
  externalTicketUrl?: string;
  // Display currency + organizer-entered price range for external events.
  currency?: 'SZL' | 'ZAR';
  priceMin?: number;
  priceMax?: number;
}

export interface TicketType {
  isAllocation?: boolean;
  _id: string;
  name: string; // e.g., "VIP", "General", "Early Bird"
  price: number;
  quantity: number; // Total tickets of this type
  sold: number; // Number sold — includes wristband/tag batches; kept as-is
  // for inventory/available math and the quantity-adjustment guards.
  available: number; // quantity - sold
  description?: string;
  isSoldOut?: boolean; // Manual sold-out flag
  // Live, wristband-excluded figures for display — see Event.salesSummary.
  realSold?: number;
  tagsPrinted?: number;
}

export interface EventFormData {
  name: string;
  description?: string;
  venue: string;
  eventLocation?: { lat: number; lng: number } | null;
  // Required at creation (backend rejects a missing value); optional on an
  // update PATCH, where omitting it just leaves the stored category alone.
  category: EventCategory;
  eventDate: string; // For single-day: event date. For multi-day: start date
  startTime: string; // For single-day: start time. For multi-day: start datetime
  endTime: string; // For single-day: end time. For multi-day: end datetime
  isMultiDay?: boolean;
  // Optional — total capacity is derived server-side from the sum of ticket
  // quantities, so the create form no longer asks for it.
  capacity?: number;
  ticketTypes: {
    name: string;
    price: number;
    quantity: number; // Changed from capacity
    description?: string;
  }[];
  // Who sells the tickets — see Event.ticketing. Defaults to 'carrot' when
  // omitted (backward compatible with events created before this field
  // existed).
  ticketing?: 'carrot' | 'external';
  externalTicketUrl?: string;
  currency?: 'SZL' | 'ZAR';
  priceMin?: number;
  priceMax?: number;
  // Admin-only. The API rejects this from a non-super-admin token, so the
  // form only ever sends it when the toggle was rendered for an admin.
  purchaseCharge?: CashlessFee | null;
  withdrawalFee?: CashlessFee | null;
  cashless?: boolean;
  // Attendance Status feature inputs — see Event.lineup / Event.outfitThemeOptions.
  lineup?: string[];
  outfitThemeOptions?: string[];
}

// Attendance Status feature types (organizer dashboard's Attendance tab — see
// EventVoteTab). Display order is fixed server-side: attending_with, busy,
// bump_into, cup, then the event-conditional artist/song/outfit questions.
// The client removed the standalone "Are you planning to attend?" question
// entirely — the api no longer materializes or returns it — so 'attend' is
// not a member of this union.
export type VoteQuestionKind = 'artist' | 'song' | 'outfit' | 'attending_with' | 'busy' | 'bump_into' | 'cup' | `custom_${string}`;

export interface VoteWindow {
  opensAt: string | null;
  closesAt: string;
  hasOpened: boolean;
  hasClosed: boolean;
}

export interface VoteOption {
  key: string;
  label: string;
}

export interface FanQuestion { kind: VoteQuestionKind; prompt: string; enabled: boolean; options: VoteOption[] }

export interface VotePreview {
  settings: FanQuestion[];
  eventId: string;
  window: VoteWindow;
  questions: Array<{ kind: VoteQuestionKind; prompt: string; order: number; options: VoteOption[] }>;
}

export interface VoteResultOption extends VoteOption {
  count: number;
  percent: number;
}

export interface VoteSongSuggestion {
  id: string;
  title: string;
  artist: string | null;
  count: number;
  suggestedAt: string;
}

export interface VoteSummaryQuestion {
  id: string;
  kind: VoteQuestionKind;
  prompt: string;
  totalVotes: number;
  leadingKey: string | null;
  options: VoteResultOption[];
  songSuggestions?: VoteSongSuggestion[];
}

export interface VoteSummary {
  eventId: string;
  eventName: string;
  window: VoteWindow;
  questions: VoteSummaryQuestion[];
}

export interface VoteCommentAuthor {
  type: 'buyer' | 'organizer';
  id: string;
  name: string | null;
  username?: string | null;
  avatarUrl: string | null;
}

export interface VoteComment {
  id: string;
  eventId: string;
  questionId: string;
  parentId: string | null;
  body: string;
  likeCount: number;
  replyCount: number;
  createdAt: string;
  author: VoteCommentAuthor;
  viewerHasLiked: boolean;
  viewerIsAuthor: boolean;
  viewerCanModerate: boolean;
  replies: VoteComment[];
}

// Share&Earn — organizer dashboard. See api/src/services/shareEarn.service.ts
// (toOrganizerCampaignView / getDashboard / listPromoters / listFlaggedReferrals)
// for the exact server-side shapes these mirror.
export type ShareEarnCampaignStatus = 'draft' | 'active' | 'paused' | 'closed';
export type ShareEarnRewardType =
  | 'points' | 'ticket_discount' | 'free_ticket' | 'upgrade' | 'voucher' | 'merchandise' | 'benefit';
export type ShareEarnRewardProvider = 'carrot' | 'organizer';
export type ShareEarnRewardTriggerKind = 'per_sale' | 'milestone' | 'top_promoter';

export interface ShareEarnRewardRule {
  ruleId: string;
  trigger: ShareEarnRewardTriggerKind;
  milestoneSalesCount?: number;
  rewardType: ShareEarnRewardType;
  provider: ShareEarnRewardProvider;
  pointsAmount?: number;
  description?: string;
  costValue?: number;
}

export interface ShareEarnCampaign {
  id: string;
  eventId: string;
  status: ShareEarnCampaignStatus;
  startsAt: string;
  endsAt: string;
  eligibleTicketTypeIds: string[];
  rewardRules: ShareEarnRewardRule[];
  maxPromoters: number | null;
  maxRewardBudget: number | null;
  rewardBudgetSpent: number;
  allowSelfReferral: boolean;
  showLeaderboard: boolean;
  requirePromoterApproval: boolean;
  registrationsPaused: boolean;
  terms: string | null;
  activatedAt: string | null;
  pausedAt: string | null;
  closedAt: string | null;
}

export interface ShareEarnCampaignDraft {
  startsAt: string;
  endsAt: string;
  eligibleTicketTypeIds: string[];
  rewardRules: Array<Omit<ShareEarnRewardRule, 'ruleId'> & { ruleId?: string }>;
  maxPromoters?: number | null;
  maxRewardBudget?: number | null;
  allowSelfReferral?: boolean;
  showLeaderboard?: boolean;
  requirePromoterApproval?: boolean;
  terms?: string;
}

export interface ShareEarnTopPromoter {
  promoterId: string;
  buyer: { id: string; name: string | null; username: string | null; avatarUrl: string | null } | null;
  confirmedSalesCount: number;
  ticketsSoldCount: number;
}

export interface ShareEarnDashboard {
  campaign: ShareEarnCampaign;
  registeredPromoters: number;
  linkClicks: number;
  uniqueVisitors: number;
  ticketSalesGenerated: number;
  revenueGenerated: number;
  pendingRewards: number;
  confirmedRewards: number;
  redeemedRewards: number;
  totalCampaignRewardCost: number;
  conversionRate: number;
  remainingRewardBudget: number | null;
  topPromoters: ShareEarnTopPromoter[];
}

export interface ShareEarnPromoterAdmin {
  promoterId: string;
  buyer: { id: string; name: string | null; username: string | null; avatarUrl: string | null; phone?: string | null; email?: string | null } | null;
  referralCode: string;
  status: 'pending_approval' | 'active' | 'paused' | 'disqualified';
  clicks: number;
  uniqueVisitors: number;
  checkoutAttempts: number;
  confirmedSalesCount: number;
  ticketsSoldCount: number;
  eligibleSalesValue: number;
  pendingRewardsCount: number;
  confirmedRewardsCount: number;
  redeemedRewardsCount: number;
  joinedAt: string;
}

export interface ShareEarnPromotersPage {
  total: number;
  page: number;
  limit: number;
  promoters: ShareEarnPromoterAdmin[];
}

export interface ShareEarnFlaggedReferral {
  id: string;
  status: 'pending' | 'confirmed' | 'reversed' | 'disqualified';
  flaggedReason: string | null;
  eligibleTicketCount: number;
  eligibleSalesValue: number;
  createdAt: string;
  promoter: { id: string; buyerName: string | null; username: string | null } | null;
  referredBuyer: { id: string; name: string | null; username: string | null } | null;
}

// Event creator (organizer) + their event history — powers the admin
// "Creator" panel on the event detail page.
export interface EventCreator {
  _id: string;
  businessName: string;
  email?: string;
  phoneNumber?: string;
  primaryContact?: string;
  businessType?: string;
  verificationStatus?: VerificationStatus;
  verifiedAt?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface EventCreatorSummary {
  creator: EventCreator;
  stats: {
    totalEvents: number;
    totalTicketsSold: number;
    totalRevenue: number;
  };
  events: Array<{
    _id: string;
    name: string;
    status: Event['status'];
    eventDate: string;
    venue: string;
    totalTicketsSold: number;
    totalRevenue: number;
    capacity: number;
    posterUrl?: string;
    thumbnailUrl?: string;
    createdAt: string;
    // Returned by GET /events/:id/creator since the accounting-currency
    // change; `?? 'SZL'` guards only legacy docs that predate the field.
    currency?: 'SZL' | 'ZAR';
  }>;
}

// Sales Types
export interface TicketSale {
  _id: string;
  eventId: string;
  event?: Event;
  ticketTypeId: string;
  ticketType?: TicketType;
  quantity: number;
  totalAmount: number;
  // DISPLAY currency snapshot (from event.currency at sale time) — what the
  // buyer/organizer see. Absent on sales made before this field existed.
  currency?: 'SZL' | 'ZAR';
  // Rail-native SETTLEMENT currency actually used (card charges settle in
  // ZAR regardless of display currency; everything else settles in SZL).
  // Only worth surfacing when it differs from `currency` — see ticket.model.ts.
  settlementCurrency?: 'SZL' | 'ZAR';
  // Economic snapshot: what was actually charged on the settlement rail (may
  // differ from totalAmount when display and settlement currencies differ).
  amountCharged?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  soldAt?: string;
  paymentMethod: PaymentMethodValue;
  paymentStatus: 'pending' | 'paid' | 'completed' | 'refunded' | 'failed';
  tickets: Ticket[];
  // Individual tickets as populated by the sales list endpoint (each carries
  // its scannable `ticketId` code and `ticketType` name).
  ticketIds?: Ticket[];
  vendorId: string;
  soldBy: string;
  soldByName?: string;
  // "Where bought" — set by the API at sale time.
  channel?: 'online' | 'box_office' | 'reseller_pos';
  // Populated reseller/hub for reseller_pos sales (name only).
  resellerId?: { _id: string; name: string } | string;
  hubId?: { _id: string; name: string } | string;
  createdAt: string;
  refundedAt?: string;
  refundReason?: string;
}

export interface Ticket {
  _id: string;
  ticketId: string; // QR code ID
  saleId: string;
  eventId: string;
  ticketTypeId?: string;
  ticketType?: string; // denormalized ticket type name (e.g. "VIP")
  // Who this INDIVIDUAL ticket is for — the per-ticket recipient captured at
  // the till, or the sale's buyer when none was given. Returned by
  // POST /tickets/sales/sell and PATCH /tickets/:ticketId/recipient. Optional
  // because older endpoints project a narrower ticket.
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  status: 'valid' | 'used' | 'refunded' | 'cancelled';
  scannedAt?: string;
  scannedBy?: string;
  createdAt: string;
  // Snapshot of the event's DISPLAY currency at mint time.
  currency?: 'SZL' | 'ZAR';
}

/** One ticket's own recipient. Every field optional — a partially-filled row
 *  is valid until the chosen channel needs its contact field. */
export interface TicketRecipient {
  name?: string;
  phone?: string;
  email?: string;
}

export type SendChannel = 'sms' | 'email';

export interface SellTicketsRequest {
  registration?: RegistrationInput;
  eventId: string;
  /** One entry per tier. A single-tier sale is a one-element array. */
  items: Array<{
    ticketTypeId: string;
    quantity: number;
    /** Sparse, applied in order. Absent entries fall back to the buyer. */
    recipients?: TicketRecipient[];
  }>;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  paymentMethod: PaymentMethodValue;
  walletCardNumber?: string;
  walletPin?: string;
}

// POST /tickets/sales/sell responds with the sale AND the minted tickets. The
// API client unwraps the `data` envelope, so this is the shape callers see.
export interface SellTicketsResponse {
  sale: TicketSale;
  tickets: Ticket[];
}

// Scan Types
export interface ScanRecord {
  _id: string;
  // Populated by the scans endpoint: the scanned Ticket object (carries the
  // scannable `ticketId` code). May be a raw id string if not populated.
  ticketId: string | Ticket;
  ticket?: Ticket;
  eventId: string;
  event?: Event;
  scannedBy: string;
  scannedByName?: string;
  // Normalized two-state status (matches the API's `status` field); the raw
  // outcome stays in `scanResult` for failure-reason display.
  status: 'success' | 'failed';
  scanResult?: 'success' | 'already_scanned' | 'invalid_ticket' | 'wrong_event' | 'cancelled';
  failureReason?: string;
  notes?: string;
  scannedAt?: string;
  createdAt: string;
}

export interface ScanStats {
  totalScans: number;
  successfulScans: number;
  failedScans: number;
  alreadyScannedCount: number;
}

export interface ValidateTicketRequest {
  ticketId: string;
}

export interface CheckInRequest {
  ticketId: string;
  notes?: string;
}

export interface ValidateTicketResponse {
  valid: boolean;
  ticket?: Ticket;
  event?: Event;
  ticketType?: TicketType;
  message: string;
}

// Analytics Types
export interface DashboardStats {
  totalRevenue: number;
  ticketsSold: number;
  activeEvents: number;
  todayScans: number;
  revenueChange?: number; // percentage change from previous period
  salesChange?: number;
  eventsChange?: number;
  scansChange?: number;
}

export interface SalesStats {
  totalSales: number;
  totalRevenue: number;
  totalRefunds: number;
  refundedAmount: number;
  averageSaleAmount: number;
  salesByPaymentMethod: {
    cash: number;
    keshless_wallet: number;
  };
}

export interface RevenueStats {
  period: string;
  totalRevenue: number;
  ticketsSold: number;
  averageTicketPrice: number;
  revenueByEvent: {
    eventId: string;
    eventName: string;
    revenue: number;
    ticketsSold: number;
  }[];
  revenueByPaymentMethod: {
    method: PaymentMethodValue;
    amount: number;
    count: number;
  }[];
  dailyRevenue?: {
    date: string;
    revenue: number;
    ticketsSold: number;
  }[];
  revenueByChannel?: Array<{ channel: string; amount: number; count: number }>;
  topResellerSources?: Array<{ resellerName: string; hubName: string; amount: number; count: number }>;
}

/**
 * One slice of an event's money — by payment method or by sales channel.
 *
 * The fee fields are OPTIONAL because the API withholds them from organizers:
 * the booking fee is Carrot's margin on the buyer, and `charged`
 * (face + bookingFee) would hand it back by subtraction. Their presence is
 * therefore the signal for whether to render fee columns at all — there is no
 * separate client-side permission check to keep in sync.
 */
export interface EventFinancialsRow {
  sales: number;
  tickets: number;
  face: number;
  platformFee: number;
  resellerCommission: number;
  organizerProceeds: number;
  /** Super-admin only — absent for organizers. */
  bookingFee?: number;
  /** Super-admin only — absent for organizers. */
  absorbedFee?: number;
  /** Super-admin only — absent for organizers. */
  charged?: number;
}

export interface EventFinancials {
  currency: 'SZL' | 'ZAR';
  byMethod: (EventFinancialsRow & { method: PaymentMethodValue })[];
  byChannel: (EventFinancialsRow & { channel: string })[];
  totals: {
    face: number;
    platformFees: number;
    resellerCommission: number;
    organizerProceeds: number;
    // Super-admin only — see EventFinancialsRow.
    bookingFees?: number;
    absorbedFees?: number;
    charged?: number;
    carrotEarned?: number;
  };
  // Tickets that were paid for, and what they actually averaged.
  paid: { sales: number; tickets: number; averageTicketPrice: number };
  // Free entries — wristband batches and price-0 tiers. Kept out of `paid` so
  // they can't drag the average ticket price down.
  comps: { sales: number; tickets: number };
  // Where the proceeds physically are. `availableNow` is the only figure that
  // is actually payable today.
  custody: {
    withCarrot: number;
    withResellersUnremitted: number;
    withResellersRemitted: number;
    withVendor: number;
    availableNow: number;
  };
  failed: { sales: number; tickets: number; face: number };
}

export interface EventAnalytics {
  event: {
    id: string;
    name: string;
    venue: string;
    eventDate: string;
    status: string;
  };
  sales: {
    totalSales: number;
    totalRevenue: number;
    ticketsSold: number;
    // Platform-printed wristband/tag batches — zero-amount admission tags,
    // reported separately so they don't inflate ticketsSold/totalSales.
    tagsPrinted: number;
    cashSales: number;
    checkedIn: number;
    checkInRate: number;
  };
  ticketTypes: {
    name: string;
    price: number;
    quantity: number;
    sold: number;
    available: number;
    revenue: number;
  }[];
}

// Query Parameters
export interface EventQueryParams {
  page?: number;
  limit?: number;
  status?: 'draft' | 'published' | 'cancelled' | 'completed';
  search?: string;
  /** Platform staff only: narrow the platform-wide list to one organizer. */
  vendorId?: string;
}

export interface SalesQueryParams {
  generatedHistory?: boolean;
  page?: number;
  limit?: number;
  eventId?: string;
  paymentMethod?: PaymentMethodValue;
  paymentStatus?: 'pending' | 'completed' | 'refunded' | 'failed';
  channel?: 'online' | 'box_office' | 'reseller_pos';
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface ScanQueryParams {
  page?: number;
  limit?: number;
  eventId?: string;
  status?: 'success' | 'failed';
  startDate?: string;
  endDate?: string;
}

export interface StatsQueryParams {
  startDate?: string;
  endDate?: string;
  eventId?: string;
  channel?: 'online' | 'box_office' | 'reseller_pos';
}

// Pagination
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// API Error
export interface ApiError {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
}

// Platform Users (registered buyers) — admin Users tab
export interface PlatformUser {
  id: string;
  name: string | null;
  phone: string | null; // email-only buyers have none
  email: string | null; // phone-only (legacy) buyers have none
  createdAt: string;
  lastLoginAt: string | null;
  ticketsBought: number;
  totalSpent: number;
  lastPurchaseAt: string | null;
}

export interface UsersListResponse {
  users: PlatformUser[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface UserAnalytics {
  totalUsers: number;
  newThisWeek: number;
  newThisMonth: number;
  activeBuyers: number;
  signups: { date: string; count: number }[];
}

// Venue trading (venue trading spec) — a vendor's day-to-day premises.
export type VenueStatus = 'active' | 'suspended';

export interface VenueSummary {
  id: string;
  name: string;
  currency: Currency;
  status: VenueStatus;
  activatedAt: string;
}

// GET /api/tickets/venue. `eligible` decides whether the Venue section applies
// at all: a venue-type account (waiting to be switched on) or any account
// that has a venue.
export interface MyVenueResponse {
  venue: VenueSummary | null;
  eligible: boolean;
}

// Organizers (vendors) — admin Organizers tab
export type OrganizerVerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

// Account type — exactly one per account, decided by the API (never derived
// here): services, then venues, then transport, then events for everyone else.
export type OrganizerType = 'events' | 'venues' | 'services' | 'transport';

export type OrganizerSort = 'newest' | 'oldest' | 'name';

// Venue trading state of a venue-type account: 'none' = no Venue record yet.
export type OrganizerVenueTrading = 'on' | 'suspended' | 'none';

export interface Organizer {
  id: string;
  businessName: string;
  email: string | null;
  phoneNumber: string | null;
  primaryContact: string | null;
  businessType: string | null;
  operatorType?: string;
  serviceCategories?: string[];
  verificationStatus: OrganizerVerificationStatus;
  verifiedAt: string | null;
  rejectionReason: string | null;
  isActive: boolean;
  createdAt: string;
  eventCount: number;
  ticketsSold: number;
  revenue: number;
  venue?: VenueSummary | null;
  type: OrganizerType;
}

export interface OrganizersListParams {
  search?: string;
  status?: OrganizerVerificationStatus;
  type?: OrganizerType;
  /** Only with type 'venues' — the API refuses it otherwise (400). */
  venueTrading?: OrganizerVenueTrading;
  /** Only with type 'services' — the API refuses it otherwise (400). */
  category?: string;
  sort?: OrganizerSort;
  page?: number;
  limit?: number;
}

export interface OrganizersListResponse {
  organizers: Organizer[];
  /** Verification breakdown within the requested type, ignoring every other filter. */
  statusCounts: Partial<Record<OrganizerVerificationStatus, number>>;
  /** Accounts per type, ignoring every filter. `all` is the sum of the four. */
  typeCounts: Record<OrganizerType | 'all', number>;
  /** Distinct service categories in use, A–Z. */
  serviceCategories: string[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

// Fees (booking charges) — admin Fees tab
export interface FeeMethodBreakdown {
  method: string;
  bookingFees: number;
  /** Booking fee the ORGANIZER covered instead of the buyer (absorbing events). */
  absorbedFees: number;
  platformFees: number;
  totalFees: number;
  ticketsSold: number;
  salesCount: number;
}

export interface FeeByEventRow {
  eventId: string;
  eventName: string;
  ticketsSold: number;
  faceValue: number;
  bookingFees: number;
  /** Booking fee the ORGANIZER covered instead of the buyer (absorbing events). */
  absorbedFees: number;
  platformFees: number;
  totalFees: number;
  byMethod: FeeMethodBreakdown[];
  // Returned by GET /admin/fees since the accounting-currency change;
  // `?? 'SZL'` guards only legacy docs that predate the field.
  currency?: 'SZL' | 'ZAR';
}

export interface FeeTotals {
  eventCount: number;
  ticketsSold: number;
  faceValue: number;
  bookingFees: number;
  /** Booking fee the ORGANIZER covered instead of the buyer (absorbing events). */
  absorbedFees: number;
  platformFees: number;
  totalFees: number;
}

export interface FeesResponse {
  events: FeeByEventRow[];
  totals: FeeTotals;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateOrganizerData {
  businessName: string;
  operatorType: 'events' | 'transport' | 'both';
  email?: string;
  phoneNumber?: string;
  password: string;
  primaryContact?: string;
}

// ── Transport (bus) module — mirrors the Events management shapes above.
// Vehicle types define the seat layout; routes are origin→destination fare
// templates; trips are scheduled runs of a route on a vehicle type; bookings
// are individual seat purchases against a trip.

export type SeatScheme = 'sequential' | 'row_letter' | 'passenger_count';

export interface VehicleType {
  _id: string;
  name: string;
  totalSeats: number;
  seatScheme: SeatScheme;
  layoutJson?: { rows: number; seatsPerRow: number } | null;
  registrations: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface VehicleTypeFormData {
  name: string;
  totalSeats: number;
  seatScheme: SeatScheme;
  layoutJson?: { rows: number; seatsPerRow: number } | null;
  registrations?: string[];
}

export interface TransportRoute {
  _id: string;
  name: string;
  originCity: string;
  destinationCity: string;
  stops?: string[];
  farePerSeat: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RouteFormData {
  name: string;
  originCity: string;
  destinationCity: string;
  stops?: string[];
  farePerSeat: number;
}

export type TripStatus = 'scheduled' | 'boarding' | 'departed' | 'completed' | 'cancelled';

// route/vehicleType come back populated in list/get responses.
export interface Trip {
  _id: string;
  routeId: string | { _id: string; name: string; originCity: string; destinationCity: string; farePerSeat: number };
  vehicleTypeId: string | { _id: string; name: string; seatScheme: SeatScheme };
  departureTime: string;
  arrivalTime?: string;
  vehicleReg?: string;
  totalSeats: number;
  soldCount: number;
  reservedCount: number;
  seatScheme: SeatScheme;
  status: TripStatus;
  createdAt?: string;
}

export interface TripFormData {
  routeId: string;
  vehicleTypeId: string;
  departureTime: string;
  arrivalTime?: string;
  vehicleReg?: string;
  reservedSeatNumbers?: string[];
  reservedCount?: number;
  reservedNote?: string;
}

export interface TransportSeat {
  _id?: string;
  seatNumber: string;
  isBooked: boolean;
  isReserved: boolean;
}

export interface TripDetail {
  trip: Trip;
  availableSeats: number;
  seats: TransportSeat[];
}

export interface TransportBooking {
  _id: string;
  bookingRef: string;
  qrCode?: string;
  tripId: string | { _id: string };
  passengerName: string;
  passengerPhone: string;
  seatNumber?: string;
  fareAmount: number;
  totalAmount: number;
  status: string;
  createdAt?: string;
}

// ── Organizer cashless report (NFC closed-loop) ────────────────────────────
export interface CashlessVendorRow {
  merchantId: string;
  name: string;
  gross: number;      // cents charged
  commission: number; // cents Carrot kept
  net: number;        // cents owed to the vendor
  chargeCount: number;
}

export interface CashlessCashierRow extends DeskTopupTotals {
  cashierId: string;
  name: string;
  toppedUp: number;  // cents loaded
  withdrawn: number; // cents handed back
  txnCount: number;
}

export interface CashlessSummary extends DeskTopupTotals {
  event?: { id: string; name: string };
  circulated: number; // Σ top-ups
  spent: number;      // Σ vendor charges
  withdrawn: number;  // Σ cash-outs
  leftBehind: number; // Σ remaining wallet balances (un-withdrawn)
  fees: number;       // Carrot commission collected
  withdrawalFees: number;
  withdrawalPayouts: number;
  purchaseCharges: number; // Customer charges owed to organizer
  walletsFunded: number;
  vendors: CashlessVendorRow[];
  cashiers: CashlessCashierRow[];
}

export interface CashlessTxn {
  id: string;
  type: 'topup' | 'withdrawal' | 'purchase';
  method?: DeskTopupMethod | 'office_cash';
  amount: number; // cents
  at: string;     // ISO
  /** WHO moved the money: vendor name (purchase) or cashier/reseller name (top-up/cash-out). */
  actorName?: string;
  actorType?: string;
  actorId?: string | null;
  bandUid?: string;
  /** The caller's own reference (clientTxnId) — what a support query is traced by. */
  ref?: string | null;
  status?: string;
  reversal?: { staffName: string; reason: string; at: string; restocked: boolean };
  walletId?: string;
  /**
   * The tag this moved on, as it was AT THE TIME. Null when the wallet had no
   * band bound then — a desk top-up before the attendee collected their tag.
   */
  tagUid?: string | null;
  feeAmount?: number;
  payoutAmount?: number;
  purchaseChargeAmount?: number;
  fee?: number;
  netAmount?: number;
}

export interface CashlessTxnsResult {
  transactions: CashlessTxn[];
  page: number;
  limit: number;
  hasMore: boolean;
}
