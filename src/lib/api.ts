import { clearGrowthEventSelections } from "./growthEventSelection";
import { appendImageUpload, imageUploadSource, type ImageUploadCrop } from "./image";
import type { GrowthReportingPreferences, GrowthAudienceReport, GrowthWalletData, GrowthActivityParams, GrowthActivityData, GrowthAsset, GrowthSearchEvent, GrowthEventRedemptions, GrowthEventSummary } from '@/types/growthWallet';
import type { RegistrationForm, TicketRegistration } from '@/registration/form';
import { isViewerSessionContext } from '@/lib/viewerDashboard';
import type { GuaranteeRequest, GuaranteeInput } from '@/types/guarantee';
import type { TagWithdrawalRequest, TagWithdrawalStatus } from '@/types/tagWithdrawal';
import type { PayoutBank, EventPayoutRequest, EventPayoutOverview, PayoutStatus } from '@/types/eventPayout';
import type { EventCoupon, CreateCouponsInput } from '@/types/eventCoupon';
import type { DeskTopupMethod, DeskTopupTotals } from '@/lib/deskPaymentMethod';
import type {
  LoginCredentials,
  RegisterData,
  RegistrationOtpRequest,
  RegistrationOtpResponse,
  AuthResponse,
  ForgotPasswordResponse,
  ResetPasswordData,
  AuthUser,
  Event,
  EventFormData,
  EventQueryParams,
  EventCreatorSummary,
  TicketSale,
  TicketRecipient,
  SendChannel,
  SellTicketsRequest,
  SellTicketsResponse,
  SalesQueryParams,
  ScanRecord,
  ScanStats,
  ValidateTicketRequest,
  CheckInRequest,
  ValidateTicketResponse,
  ScanQueryParams,
  DashboardStats,
  SalesStats,
  RevenueStats,
  EventAnalytics,
  EventFinancials,
  StatsQueryParams,
  PaginatedResponse,
  PaymentMethodSettings,
  Reseller,
  ResellerHub,
  ResellerOperator,
  ResellerSettlementPreview,
  ResellerSettlement,
  OrganizerPayoutPreview,
  OrganizerPayout,
  HubAnalytics,
  UsersListResponse,
  UserAnalytics,
  Organizer,
  OrganizersListParams,
  OrganizersListResponse,
  OrganizerVerificationStatus,
  VenueStatus,
  VenueSummary,
  MyVenueResponse,
  CreateOrganizerData,
  FeesResponse,
  VehicleType,
  VehicleTypeFormData,
  TransportRoute,
  RouteFormData,
  Trip,
  TripFormData,
  TripStatus,
  TripDetail,
  TransportBooking,
  CashlessSummary,
  CashlessTxnsResult,
  VotePreview,
  VoteSummary,
  VoteComment,
  ShareEarnCampaign,
  ShareEarnCampaignDraft,
  ShareEarnDashboard,
  ShareEarnPromotersPage,
  ShareEarnFlaggedReferral,
} from '@/types';
import type { WristbandDesignDoc } from '@/lib/wristband/design';
import type { Currency } from '@/lib/currency';
import { operatorsBase, stallsBase, stockBase, type StockScope } from '@/lib/stockScope';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const APP_API_KEY = import.meta.env.VITE_APP_API_KEY || '';

/**
 * A request the server throttled (HTTP 429), carrying the exact number of
 * seconds until it will be accepted.
 *
 * Lets a caller render a real countdown instead of showing a dead-end error and
 * making the user guess when to try again. `retryAfterSeconds` is read from the
 * standard `Retry-After` header (the API exposes it via CORS); the "please wait
 * N seconds" copy is only a fallback for endpoints not yet migrated, so the
 * countdown never silently depends on wording.
 */
export class RateLimitedError extends Error {
  // Declared and assigned explicitly rather than as a constructor parameter
  // property: this project builds with `erasableSyntaxOnly`, which rejects
  // syntax that needs runtime emit.
  readonly retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds: number) {
    super(message);
    this.name = 'RateLimitedError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** Default when neither the header nor the copy says: the backend's OTP window. */
const DEFAULT_RETRY_AFTER_SECONDS = 60;

function retryAfterSecondsFrom(response: Response, message: string): number {
  const header = Number(response.headers.get('Retry-After'));
  if (Number.isFinite(header) && header > 0) return Math.ceil(header);

  const fromCopy = /wait\s+(\d+)\s+second/i.exec(message);
  if (fromCopy) return Number(fromCopy[1]);

  return DEFAULT_RETRY_AFTER_SECONDS;
}

/** `?from=&to=` for a venue range; empty for an event or no range. */
function rangeQuery(scope: StockScope, range?: { from: string; to: string }): string {
  if (scope.kind !== 'venue' || !range) return '';
  return `?${new URLSearchParams({ from: range.from, to: range.to }).toString()}`;
}

export class ApiClient {
  private baseUrl: string;
  private token: string | null;
  private refreshToken: string | null;
  private isRefreshing: boolean = false;
  private refreshPromise: Promise<any> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.token = localStorage.getItem('keshless_tickets_token');
    this.refreshToken = localStorage.getItem('keshless_tickets_refresh_token');
  }

  private getToken(): string | null {
    const token = localStorage.getItem('keshless_tickets_token');
    this.token = token;
    return token;
  }

  private getRefreshToken(): string | null {
    const refreshToken = localStorage.getItem('keshless_tickets_refresh_token');
    this.refreshToken = refreshToken;
    return refreshToken;
  }

  partnerSite = {
    availability: (slug:string) => this.request<{slug:string;available:boolean}>('/tickets/partner-site/availability?'+new URLSearchParams({slug})),
    connect: (kind:'platform'|'custom',revision:number) => this.request<{name:string;active:boolean}>('/tickets/partner-site/connect/'+kind,{method:'POST',body:JSON.stringify({revision})}),
    read: () => this.request<import('@/features/partners/site').Workspace>('/tickets/partner-site'),
    save: (body: {draft: import('@/features/partners/site').Design; domain: string; slug: string; revision: number}) =>
      this.request<Omit<import('@/features/partners/site').Workspace, 'events'>>('/tickets/partner-site', {method:'PUT',body:JSON.stringify(body)}),
    act: (action: 'publish'|'pause'|'verify', revision: number) =>
      this.request<Omit<import('@/features/partners/site').Workspace, 'events'>>('/tickets/partner-site/'+action, {method:'POST',body:JSON.stringify({revision})}),
    image: (image: File) => {
      const body = new FormData();
      body.append('image',image);
      return this.request<{url:string}>('/tickets/partner-site/image',{method:'POST',body});
    },
  };

  growthWallet = {
    searchEvents: (search: string, page: number) => this.request<{events: GrowthSearchEvent[]; page: number; hasMore: boolean}>(`/tickets/growth-wallet/admin/events?${new URLSearchParams({search, page: String(page)})}`),
    getReportingPreferences: () => this.request<{preferences: GrowthReportingPreferences | null}>('/tickets/growth-wallet/reporting-preferences'),
    saveReportingPreferences: (preferences: GrowthReportingPreferences) => this.request<{preferences: GrowthReportingPreferences}>('/tickets/growth-wallet/reporting-preferences', {method: 'PATCH', body: JSON.stringify(preferences)}),
    audience: () => this.request<GrowthAudienceReport>('/tickets/growth-wallet/audience'),
    adminEarnings: (eventId: string | undefined, params: {from?: string; to?: string; organizerId?: string}) => this.request<GrowthEventSummary>(`/tickets/growth-wallet/admin/earnings?${new URLSearchParams(Object.entries({...params, eventId}).filter(([,v]) => v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`),
    adminRedemptions: (eventId: string | undefined, params: {page: number; organizerId?: string; status?: string; from?: string; to?: string}) => this.request<GrowthEventRedemptions>(`/tickets/growth-wallet/admin/redemptions?${new URLSearchParams(Object.entries({...params, eventId}).filter(([,v]) => v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`),
    adminAudience: (eventId?: string, linkPage = 1, filters: {from?: string; to?: string; currency?: string} = {}) => this.request<GrowthAudienceReport>(`/tickets/growth-wallet/admin/audience?${new URLSearchParams({linkPage: String(linkPage), ...(eventId ? {eventId} : {}), ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value))})}`),
    dashboard: () => this.request<GrowthWalletData>('/tickets/growth-wallet'),
    adminActivity: (eventId: string | undefined, params: GrowthActivityParams) => this.request<GrowthActivityData>(`/tickets/growth-wallet/admin/activity?${new URLSearchParams(Object.entries({...params, eventId}).filter(([,v]) => v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`),
    exportAdminActivity: (eventId: string | undefined, params: GrowthActivityParams) => this.downloadStatement(`/tickets/growth-wallet/admin/activity/export?${new URLSearchParams(Object.entries({...params, eventId}).filter(([k,v]) => !['page','limit'].includes(k) && v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`, 'carrot-event-earnings-history.csv'),
    activity: (params: GrowthActivityParams) => this.request<GrowthActivityData>(`/tickets/growth-wallet/activity?${new URLSearchParams(Object.entries(params).filter(([,v]) => v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`),
    sync: () => this.request<{ processed: number; failed: number }>('/tickets/growth-wallet/sync', { method: 'POST' }),
    reserve: (input: { offerId: string; eventId: string; amount: number; asset:GrowthAsset; requestKey: string }) => this.request('/tickets/growth-wallet/redemptions', { method: 'POST', body: JSON.stringify(input) }),
    createLink:(eventId:string,name:string)=>this.request('/tickets/growth-wallet/links',{method:'POST',body:JSON.stringify({eventId,name})}),
    setLinkActive:(id:string,active:boolean)=>this.request(`/tickets/growth-wallet/links/${id}`,{method:'PATCH',body:JSON.stringify({active})}),
    applyPartnership:(kind:'preferred'|'exclusive',note:string)=>this.request('/tickets/growth-wallet/partnerships',{method:'POST',body:JSON.stringify({kind,note})}),
    admin:<T>(path='',body?:unknown)=>this.request<T>(`/tickets/growth-wallet/admin${path}`,body===undefined?undefined:{method:'POST',body:JSON.stringify(body)}),
    fulfil:(vendorId:string,id:string,reference:string)=>this.request(`/tickets/growth-wallet/owners/${vendorId}/redemptions/${id}/fulfil`,{method:'POST',body:JSON.stringify({reference})}),
    cancel: (id: string) => this.request(`/tickets/growth-wallet/redemptions/${id}/cancel`, { method: 'POST' }),
    export: (params: GrowthActivityParams) => this.downloadStatement(`/tickets/growth-wallet/activity/export?${new URLSearchParams(Object.entries(params).filter(([k,v]) => !['page','limit'].includes(k) && v !== undefined && v !== '').map(([k,v]) => [k,String(v)]))}`, 'carrot-earnings-history.csv'),
  };

  marketplace<T>(path: string, options?: RequestInit): Promise<T> {
    return this.request<T>('/marketplace' + path, options);
  }

  guarantees = {
    providers: () => this.request<{ _id: string; businessName: string }[]>('/guarantees/providers'),
    list: (eventId?: string, admin = false) => this.request<GuaranteeRequest[]>(eventId ? `/guarantees/events/${eventId}` : admin ? '/guarantees/admin' : '/guarantees/provider'),
    submit: (eventId: string, input: GuaranteeInput, requestId?: string) => this.request<GuaranteeRequest>(`/guarantees/events/${eventId}${requestId ? `/${requestId}` : ''}`, { method: requestId ? 'PUT' : 'POST', body: JSON.stringify(input) }),
    respond: (id: string, status: string, note: string, admin = false) => this.request<GuaranteeRequest>(`/guarantees/${id}/${admin ? 'status' : 'response'}`, { method: 'POST', body: JSON.stringify({ status, note }) }),
    attach: (id: string, file: File) => {
      const body = new FormData(); body.append('agreement', file);
      return this.request(`/guarantees/${id}/agreement`, { method: 'POST', body });
    },
    agreement: async (id: string) => {
      const headers: Record<string, string> = {};
      const token = this.getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      if (APP_API_KEY) headers['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/guarantees/${id}/agreement`, { headers });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not download agreement');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'agreement.pdf'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers as Record<string, string>,
    };

    if (APP_API_KEY) {
      headers['x-api-key'] = APP_API_KEY;
    }

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    console.log('[ApiClient] Request:', {
      method: options.method || 'GET',
      url,
      hasToken: !!token,
    });

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      console.log('[ApiClient] Response:', {
        status: response.status,
        ok: response.ok,
        url,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({
          message: 'An error occurred',
        }));

        const errorMessage = error.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('[ApiClient] Request failed:', {
          status: response.status,
          message: errorMessage,
          url,
        });

        // Handle token expiry with automatic refresh
        if (
          response.status === 401 &&
          (errorMessage.includes('Token has expired') || errorMessage.includes('expired')) &&
          !endpoint.includes('/tickets/auth/refresh') &&
          !endpoint.includes('/tickets/auth/login') &&
          !endpoint.includes('/tickets/auth/logout') &&
          this.getRefreshToken()
        ) {
          console.log('[ApiClient] Token expired, attempting refresh...');

          try {
            await this.handleTokenRefresh();
            console.log('[ApiClient] Retrying request with refreshed token...');
            return this.request<T>(endpoint, options);
          } catch (refreshError) {
            console.error('[ApiClient] Token refresh failed, redirecting to login');
            throw new Error('Session expired. Please log in again.');
          }
        }

        if (response.status === 429) {
          throw new RateLimitedError(errorMessage, retryAfterSecondsFrom(response, errorMessage));
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('[ApiClient] Request successful:', { url });
      return data.data || data;
    } catch (error: any) {
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('[ApiClient] Network error:', {
          message: 'Failed to connect to server',
          url,
        });
        throw new Error('Network error: Unable to connect to server. Please check your internet connection.');
      }
      throw error;
    }
  }

  setToken(token: string, refreshToken?: string) {
    console.log('[ApiClient] Setting new token', { hasRefreshToken: !!refreshToken });
    this.token = token;
    localStorage.setItem('keshless_tickets_token', token);

    if (refreshToken) {
      this.refreshToken = refreshToken;
      localStorage.setItem('keshless_tickets_refresh_token', refreshToken);
    }
  }

  clearToken() {
    console.log('[ApiClient] Clearing tokens');
    this.token = null;
    this.refreshToken = null;
    clearGrowthEventSelections();
    localStorage.removeItem('keshless_tickets_token');
    localStorage.removeItem('keshless_tickets_refresh_token');
  }

  private async handleTokenRefresh(): Promise<void> {
    if (this.isRefreshing && this.refreshPromise) {
      console.log('[ApiClient] Refresh already in progress, waiting...');
      await this.refreshPromise;
      return;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      console.error('[ApiClient] No refresh token available');
      throw new Error('No refresh token available');
    }

    this.isRefreshing = true;
    console.log('[ApiClient] Starting token refresh...');

    this.refreshPromise = (async () => {
      try {
        const url = `${this.baseUrl}/tickets/auth/refresh`;
        const refreshHeaders: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (APP_API_KEY) refreshHeaders['x-api-key'] = APP_API_KEY;
        const response = await fetch(url, {
          method: 'POST',
          headers: refreshHeaders,
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({
            message: 'Failed to refresh token',
          }));
          throw new Error(error.message || 'Token refresh failed');
        }

        const data = await response.json();
        const tokenData = data.data || data;

        console.log('[ApiClient] Token refresh successful');
        if (this.getRefreshToken() === refreshToken) {
          this.setToken(tokenData.accessToken, tokenData.refreshToken);
        }

        this.isRefreshing = false;
        this.refreshPromise = null;
      } catch (error: any) {
        console.error('[ApiClient] Token refresh failed:', error.message);
        this.isRefreshing = false;
        this.refreshPromise = null;

        this.clearToken();
        if (typeof window !== 'undefined' && !isViewerSessionContext()) {
          window.location.href = '/login';
        }

        throw error;
      }
    })();

    await this.refreshPromise;
  }

  // Auth endpoints
  auth = {
    login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
      const response = await this.request<AuthResponse>(
        `/tickets/auth/login`,
        {
          method: 'POST',
          body: JSON.stringify(credentials),
        }
      );
      clearGrowthEventSelections();
      this.setToken(response.accessToken, response.refreshToken);
      return response;
    },

    /** Signup step 1: request a 6-digit code to the email/phone being registered. */
    requestRegistrationOtp: async (data: RegistrationOtpRequest): Promise<RegistrationOtpResponse> => {
      return this.request<RegistrationOtpResponse>(`/tickets/auth/register/request-otp`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    /** Signup step 2: verify the code + create the account. Signs in on success. */
    register: async (data: RegisterData): Promise<AuthResponse> => {
      const response = await this.request<AuthResponse>(
        `/tickets/auth/register`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      clearGrowthEventSelections();
      this.setToken(response.accessToken, response.refreshToken);
      return response;
    },

    /** Password reset step 1: request a 6-digit code to the account's email/phone. */
    requestPasswordReset: async (identifier: string): Promise<ForgotPasswordResponse> => {
      return this.request<ForgotPasswordResponse>(`/tickets/auth/forgot-password`, {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
    },

    /** Password reset step 2: verify the code + set the new password. Signs in on success. */
    resetPassword: async (data: ResetPasswordData): Promise<AuthResponse> => {
      const response = await this.request<AuthResponse>(`/tickets/auth/reset-password`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      clearGrowthEventSelections();
      this.setToken(response.accessToken, response.refreshToken);
      return response;
    },

    /** Mint a one-time handoff to sign into the brand social site seamlessly. */
    socialHandoff: async (): Promise<{ handoff: string }> => {
      return this.request<{ handoff: string }>(`/tickets/auth/handoff`, { method: 'POST' });
    },

    logout: async (): Promise<void> => {
      // Finish any rotation first so logout revokes the current credential.
      if (this.refreshPromise) await this.refreshPromise;
      const refreshToken = this.getRefreshToken();
      await this.request(`/tickets/auth/logout`, {
        method: 'POST',
        body: refreshToken ? JSON.stringify({ refreshToken }) : undefined,
      });
      this.clearToken();
    },

    getMe: async (): Promise<AuthUser> => {
      return this.request<AuthUser>(`/tickets/auth/me`);
    },
  };

  // Events endpoints
  events = {
    getEvents: async (params?: EventQueryParams): Promise<PaginatedResponse<Event>> => {
      const query = new URLSearchParams();
      if (params?.page) query.append('page', params.page.toString());
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      if (params?.vendorId) query.append('vendorId', params.vendorId);

      return this.request<PaginatedResponse<Event>>(
        `/tickets/events?${query.toString()}`
      );
    },

    getEvent: async (id: string): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}`);
    },

    // Creator (organizer) of the event + a roll-up of all their events.
    getEventCreator: async (id: string): Promise<EventCreatorSummary> => {
      return this.request<EventCreatorSummary>(`/tickets/events/${id}/creator`);
    },

    // Organizer cashless report — money moved at ONE cashless event. Totals
    // (circulated / spent / withdrawn / left-behind) + per-vendor takings +
    // per-cashier activity. Ownership is enforced server-side.
    getEventCashlessSummary: async (id: string): Promise<CashlessSummary> => {
      return this.request<CashlessSummary>(`/tickets/events/${id}/cashless/summary`);
    },

    // Full cashless transaction log for one event — top-ups, cash-outs and
    // vendor charges, paginated. `type` filters to one kind; `tagUid` narrows
    // to one tag, matched against every UID that tag has ever carried.
    getEventCashlessTransactions: async (
      id: string,
      params: { type?: 'topup' | 'withdrawal' | 'purchase'; tagUid?: string; page?: number; limit?: number } = {},
    ): Promise<CashlessTxnsResult> => {
      const q = new URLSearchParams();
      if (params.type) q.set('type', params.type);
      if (params.tagUid) q.set('tagUid', params.tagUid);
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      const qs = q.toString();
      return this.request<CashlessTxnsResult>(
        `/tickets/events/${id}/cashless/transactions${qs ? `?${qs}` : ''}`,
      );
    },

    // ---- Cashless STOCK reporting (Slice 4 endpoints; VIEW_REVENUE, ownership server-side) ----
    /**
     * The floor's tables for one event — what each waiter opened, what it is
     * worth, and where its stalls have got to with handing the stock over.
     * Read-only; the organizer never opens or settles a table themselves.
     */
    getEventTables: async (id: string): Promise<EventTablesReport> =>
      this.request<EventTablesReport>(`/tickets/events/${id}/tables`),


    createEvent: async (data: EventFormData): Promise<Event> => {
      return this.request<Event>(`/tickets/events`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    // Admin-only in practice: the API 403s `cashless` from anyone else, on
    // create as well as update (EventService gates it at every event status).
    setCashless: async (id: string, cashless: boolean): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ cashless }),
      });
    },

    // The organizer's side of that gate — ask Carrot to turn it on.
    requestCashless: async (id: string, note?: string): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}/cashless-request`, {
        method: 'POST',
        body: JSON.stringify(note ? { note } : {}),
      });
    },

    updateEvent: async (id: string, data: Partial<EventFormData>): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    deleteEvent: async (id: string): Promise<void> => {
      return this.request<void>(`/tickets/events/${id}`, {
        method: 'DELETE',
      });
    },

    publishEvent: async (id: string, opts?: { expectedStatus?: string }): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}/publish`, {
        method: 'PUT',
        body: opts?.expectedStatus ? JSON.stringify({ expectedStatus: opts.expectedStatus }) : undefined,
      });
    },

    unpublishEvent: async (id: string): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}/unpublish`, {
        method: 'PUT',
      });
    },

    // Organizer withdraws a pending_approval submission back to draft — a
    // distinct action from unpublishEvent (which also covers an admin
    // pulling a live event offline and allows overriding sold tickets).
    cancelEvent: (id: string, reason: string) => this.request<Event>(`/tickets/events/${id}/cancel`, {
      method: 'PUT', body: JSON.stringify({ reason }),
    }),

    withdrawEvent: async (id: string): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${id}/withdraw`, {
        method: 'PUT',
      });
    },

    // Ticket type management
    addTicketType: async (
      eventId: string,
      ticketType: {
        name: string;
        description?: string;
        price: number;
        quantity: number;
        // Reseller allocation block (super-admin only — enforced server-side).
        isAllocation?: boolean;
        resellerId?: string;
        allocationUnitCost?: number;
        restrictToMethod?: string;
        waiveServiceFee?: boolean;
      }
    ): Promise<Event> => {
      return this.request<Event>(`/tickets/events/${eventId}/tickets`, {
        method: 'POST',
        body: JSON.stringify(ticketType),
      });
    },

    updateTicketType: async (
      eventId: string,
      ticketTypeName: string,
      updates: {
        name?: string;
        description?: string;
        price?: number;
        quantity?: number;
      }
    ): Promise<Event> => {
      return this.request<Event>(
        `/tickets/events/${eventId}/tickets/${encodeURIComponent(ticketTypeName)}`,
        {
          method: 'PUT',
          body: JSON.stringify(updates),
        }
      );
    },

    deleteTicketType: async (eventId: string, ticketTypeName: string): Promise<Event> => {
      return this.request<Event>(
        `/tickets/events/${eventId}/tickets/${encodeURIComponent(ticketTypeName)}`,
        {
          method: 'DELETE',
        }
      );
    },

    adjustTicketQuantity: async (
      eventId: string,
      ticketTypeName: string,
      adjustment: number
    ): Promise<Event> => {
      return this.request<Event>(
        `/tickets/events/${eventId}/tickets/${encodeURIComponent(ticketTypeName)}/adjust`,
        {
          method: 'PATCH',
          body: JSON.stringify({ adjustment }),
        }
      );
    },

    markTicketSoldOut: async (
      eventId: string,
      ticketTypeName: string,
      isSoldOut: boolean
    ): Promise<Event> => {
      return this.request<Event>(
        `/tickets/events/${eventId}/tickets/${encodeURIComponent(ticketTypeName)}/sold-out`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isSoldOut }),
        }
      );
    },

    // Media upload methods
    uploadPoster: async (eventId: string, file: File): Promise<Event> => {
      const formData = new FormData();
      appendImageUpload(formData, 'poster', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/poster`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload poster');
      }

      const data = await response.json();
      return data.data;
    },

    uploadMenuItemImage: async (eventId: string, file: File): Promise<string> => {
      const formData = new FormData();
      appendImageUpload(formData, 'image', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/menu-item`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload image');
      }

      const data = await response.json();
      return data.data.media.url;
    },

    uploadThumbnail: async (eventId: string, file: File): Promise<Event> => {
      const formData = new FormData();
      appendImageUpload(formData, 'thumbnail', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/thumbnail`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload thumbnail');
      }

      const data = await response.json();
      return data.data;
    },

    uploadGalleryImages: async (eventId: string, files: File[]): Promise<Event> => {
      const formData = new FormData();
      files.forEach(file => {
        appendImageUpload(formData, 'gallery', file);
      });

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/gallery`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload gallery images');
      }

      const data = await response.json();
      return data.data;
    },

    uploadQRCode: async (eventId: string, file: File): Promise<Event> => {
      const formData = new FormData();
      appendImageUpload(formData, 'qrcode', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/qrcode`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload QR code');
      }

      const data = await response.json();
      return data.data;
    },

    deleteMedia: async (
      eventId: string,
      url: string,
      mediaType: 'poster' | 'thumbnail' | 'gallery' | 'qrcode'
    ): Promise<Event> => {
      return this.request<Event>(`/media/events/${eventId}`, {
        method: 'DELETE',
        body: JSON.stringify({ url, mediaType }),
      });
    },

    listEventMedia: async (eventId: string): Promise<{
      poster: string | null;
      thumbnail: string | null;
      gallery: string[];
      qrcode: string | null;
    }> => {
      const response = await this.request<{
        eventId: string;
        media: {
          poster: string | null;
          thumbnail: string | null;
          gallery: string[];
          qrcode: string | null;
        };
      }>(`/media/events/${eventId}/list`);
      return response.media;
    },
  };

  // Sales endpoints
  sales = {
    sellTickets: async (data: SellTicketsRequest): Promise<SellTicketsResponse> => {
      return this.request<SellTicketsResponse>(`/tickets/sales/sell`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    /** (Re)send the ticket confirmation SMS for a sale on this vendor's event.
     *  A box-office sale notifies nobody at sale time, so this is how the
     *  walk-up buyer gets their ticket. */
    sendSaleSms: async (saleId: string): Promise<{ sent: boolean }> => {
      return this.request<{ sent: boolean }>(`/tickets/sales/${saleId}/send-sms`, {
        method: 'POST',
      });
    },

    getSales: async (params?: SalesQueryParams): Promise<PaginatedResponse<TicketSale>> => {
      const query = new URLSearchParams();
      if (params?.generatedHistory) query.append('generatedHistory', 'true');
      if (params?.page) query.append('page', params.page.toString());
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.eventId) query.append('eventId', params.eventId);
      if (params?.paymentMethod) query.append('paymentMethod', params.paymentMethod);
      if (params?.paymentStatus) query.append('paymentStatus', params.paymentStatus);
      // The API has always supported this (ticketSalesQuerySchema validates it,
      // TicketService.getSales applies it) but this client dropped it, so the
      // Sales History page's Channel dropdown silently did nothing.
      if (params?.channel) query.append('channel', params.channel);
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.search) query.append('search', params.search);

      return this.request<PaginatedResponse<TicketSale>>(
        `/tickets/sales?${query.toString()}`
      );
    },

    getSale: async (id: string): Promise<TicketSale> => {
      return this.request<TicketSale>(`/tickets/sales/${id}`);
    },

    /** Patch this ticket's own recipient (name/phone/email) — at least one
     *  field required. The ticket is the single source of truth for who it
     *  gets sent to; `sendTicket` reads whatever was last set here. */
    setTicketRecipient: async (
      ticketId: string,
      recipient: TicketRecipient,
    ): Promise<{ ticket: { ticketId: string; customerName?: string; customerPhone?: string; customerEmail?: string } }> => {
      return this.request(`/tickets/${ticketId}/recipient`, {
        method: 'PATCH',
        body: JSON.stringify(recipient),
      });
    },

    /** Send (or re-send) this ticket via the given channel. No recipient
     *  payload here — PATCH the recipient first via `setTicketRecipient`. */
    sendTicket: async (ticketId: string, channel: SendChannel): Promise<{ sent: boolean }> => {
      return this.request(`/tickets/${ticketId}/send`, {
        method: 'POST',
        body: JSON.stringify({ channel }),
      });
    },
  };

  // Scans endpoints
  scans = {
    validateTicket: async (data: ValidateTicketRequest): Promise<ValidateTicketResponse> => {
      return this.request<ValidateTicketResponse>(`/tickets/scans/validate`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    checkIn: async (data: CheckInRequest): Promise<ScanRecord> => {
      return this.request<ScanRecord>(`/tickets/scans/check-in`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    getScans: async (params?: ScanQueryParams): Promise<PaginatedResponse<ScanRecord>> => {
      const query = new URLSearchParams();
      if (params?.page) query.append('page', params.page.toString());
      if (params?.limit) query.append('limit', params.limit.toString());
      if (params?.eventId) query.append('eventId', params.eventId);
      if (params?.status) query.append('status', params.status);
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);

      return this.request<PaginatedResponse<ScanRecord>>(
        `/tickets/scans?${query.toString()}`
      );
    },

    getScanStats: async (params?: StatsQueryParams): Promise<ScanStats> => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.eventId) query.append('eventId', params.eventId);

      return this.request<ScanStats>(
        `/tickets/scans/stats?${query.toString()}`
      );
    },
  };

  // Analytics endpoints
  analytics = {
    getDashboardStats: async (params?: StatsQueryParams): Promise<DashboardStats> => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.eventId) query.append('eventId', params.eventId);

      return this.request<DashboardStats>(
        `/tickets/stats/dashboard?${query.toString()}`
      );
    },

    getSalesStats: async (params?: StatsQueryParams): Promise<SalesStats> => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.eventId) query.append('eventId', params.eventId);

      return this.request<SalesStats>(
        `/tickets/stats/sales?${query.toString()}`
      );
    },

    getRevenueStats: async (params?: StatsQueryParams): Promise<RevenueStats> => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.eventId) query.append('eventId', params.eventId);
      if (params?.channel) query.append('channel', params.channel);

      return this.request<RevenueStats>(
        `/tickets/stats/revenue?${query.toString()}`
      );
    },

    getEventAnalytics: async (eventId: string, params?: StatsQueryParams): Promise<EventAnalytics> => {
      const query = new URLSearchParams();
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);

      return this.request<EventAnalytics>(
        `/tickets/stats/events/${eventId}?${query.toString()}`
      );
    },

    // Full money picture for one event — per method, per channel, and who is
    // holding the proceeds. Requires tickets:view_revenue.
    getEventFinancials: async (eventId: string): Promise<EventFinancials> =>
      this.request<EventFinancials>(`/tickets/stats/events/${eventId}/financials`),
  };

  // Platform Users endpoints (super-admin or tickets:view_users)
  users = {
    list: async (params?: { search?: string; page?: number; limit?: number }): Promise<UsersListResponse> => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.page) query.append('page', String(params.page));
      if (params?.limit) query.append('limit', String(params.limit));
      return this.request<UsersListResponse>(`/tickets/admin/users?${query.toString()}`);
    },

    analytics: async (): Promise<UserAnalytics> =>
      this.request<UserAnalytics>(`/tickets/admin/users/analytics`),
  };

  feedModerators = {
    search: (q: string) => this.request<{ id: string; name?: string; username?: string; email?: string; phone?: string; enabled: boolean }[]>(`/tickets/admin/feed-moderators/candidates?q=${encodeURIComponent(q)}`),
    setCandidate: (id: string, enabled: boolean) => this.request<{ enabled: boolean }>(`/tickets/admin/feed-moderators/candidates/${id}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
    list: () => this.request<{ kind: 'staff' | 'buyer'; id: string; name: string; username?: string; email?: string; phone?: string; enabled: boolean }[]>('/tickets/admin/feed-moderators'),
    set: (id: string, enabled: boolean) => this.request<{ enabled: boolean }>(`/tickets/admin/feed-moderators/${id}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  };

  // Venue trading — the signed-in vendor's own venue.
  venue = {
    mine: async (): Promise<MyVenueResponse> => this.request<MyVenueResponse>(`/tickets/venue`),
  };

  // Organizers admin endpoints (super-admin only)
  organizers = {
    list: async (params?: OrganizersListParams): Promise<OrganizersListResponse> => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.status) query.append('status', params.status);
      if (params?.type) query.append('type', params.type);
      if (params?.venueTrading) query.append('venueTrading', params.venueTrading);
      if (params?.category) query.append('category', params.category);
      if (params?.sort) query.append('sort', params.sort);
      if (params?.page) query.append('page', String(params.page));
      if (params?.limit) query.append('limit', String(params.limit));
      return this.request<OrganizersListResponse>(`/tickets/admin/organizers?${query.toString()}`);
    },

    updateVerification: async (
      id: string,
      data: { status: OrganizerVerificationStatus; rejectionReason?: string },
    ): Promise<Pick<Organizer, 'id' | 'verificationStatus' | 'verifiedAt' | 'rejectionReason'>> =>
      this.request(`/tickets/admin/organizers/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    create: async (data: CreateOrganizerData): Promise<{ id: string; businessName: string; operatorType: string }> =>
      this.request(`/tickets/admin/organizers`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Venue trading switch (super-admin). One venue per vendor — a second
    // switch-on is a 409 whose message the caller toasts.
    activateVenue: async (data: { vendorId: string; name: string; currency: Currency }): Promise<VenueSummary> =>
      this.request<VenueSummary>(`/tickets/admin/venues`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    setVenueStatus: async (venueId: string, status: VenueStatus): Promise<VenueSummary> =>
      this.request<VenueSummary>(`/tickets/admin/venues/${venueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  };

  // Fees endpoints (super-admin only)
  fees = {
    list: async (params?: {
      search?: string;
      eventId?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }): Promise<FeesResponse> => {
      const query = new URLSearchParams();
      if (params?.search) query.append('search', params.search);
      if (params?.eventId) query.append('eventId', params.eventId);
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      if (params?.page) query.append('page', String(params.page));
      if (params?.limit) query.append('limit', String(params.limit));
      return this.request<FeesResponse>(`/tickets/admin/fees?${query.toString()}`);
    },
  };

  viewerAccess = {
    search: (ownerId: string, q: string) => this.request<{ people: { id: string; type: 'buyer' | 'vendor'; name: string | null; username: string | null; avatarUrl: string | null }[] }>(`/tickets/organizers/${ownerId}/viewers/search?${new URLSearchParams({ q })}`),
    events: (ownerId: string) => this.request<{ _id: string; name: string }[]>(`/tickets/organizers/${ownerId}/viewer-events`),
    list: (ownerId: string) => this.request<ViewerGrant[]>(`/tickets/organizers/${ownerId}/viewers`),
    invite: (ownerId: string, input: { buyerId?: string; recipientVendorId?: string; allEvents: boolean; eventIds: string[]; sections: string[]; expiresAt?: string }) => this.request<ViewerGrant>(`/tickets/organizers/${ownerId}/viewers`, { method: 'POST', body: JSON.stringify(input) }),
    revoke: (ownerId: string, grantId: string) => this.request<ViewerGrant>(`/tickets/organizers/${ownerId}/viewers/${grantId}`, { method: 'DELETE' }),
  };

  // Settings endpoints (super-admin only)
  settings = {
    getPaymentMethods: async (): Promise<PaymentMethodSettings> =>
      this.request<PaymentMethodSettings>(`/tickets/settings/payment-methods`),

    updatePaymentMethods: async (data: PaymentMethodSettings): Promise<PaymentMethodSettings> =>
      this.request<PaymentMethodSettings>(`/tickets/settings/payment-methods`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  };

  // Reseller admin endpoints (super-admin only)
  tagWithdrawals = {
    setEnabled: (eventId: string, enabled: boolean) => this.request<{ enabled: boolean }>(`/admin/tag-withdrawals/events/${eventId}/setting`, { method: 'PUT', body: JSON.stringify({ enabled }) }),
    ...this.attendeePayouts('tag-withdrawals'),
  };

  ticketRefunds = this.attendeePayouts('ticket-refunds');

  private attendeePayouts(resource: 'tag-withdrawals' | 'ticket-refunds') {
    return {
      events: (search: string) => this.request<Array<{ id: string; name: string }>>(`/admin/${resource}/events?${new URLSearchParams({ search })}`),
      list: (search: string, status: string, page: number, eventId?: string) => {
        const query = new URLSearchParams({ search, page: String(page), ...(status ? { status } : {}), ...(eventId ? { eventId } : {}) });
        return this.request<{ items: TagWithdrawalRequest[]; total: number; page: number }>(`/admin/${resource}?${query}`);
      },
      detail: (id: string) => this.request<TagWithdrawalRequest>(`/admin/${resource}/${id}`),
      decide: (id: string, data: { status: TagWithdrawalStatus; paymentReference?: string; paymentCompleted?: boolean; rejectionReason?: string }) =>
        this.request<TagWithdrawalRequest>(`/admin/${resource}/${id}/status`, { method: 'POST', body: JSON.stringify(data) }),
    };
  }

  payoutRequests = {
    overview: (eventId: string) => this.request<EventPayoutOverview>(`/payout-requests/events/${eventId}`),
    bank: () => this.request<PayoutBank | null>('/payout-requests/bank'),
    forgetBank: () => this.request('/payout-requests/bank', { method: 'DELETE' }),
    request: (eventId: string, data: { bank?: PayoutBank; useSaved?: boolean; saveBank?: boolean; bankVersion?: string; expectedAmount: number }) =>
      this.request<EventPayoutRequest>(`/payout-requests/events/${eventId}`, { method: 'POST', body: JSON.stringify(data) }),
    list: (search: string, status: string, page: number) => {
      const query = new URLSearchParams({ search, page: String(page), ...(status ? { status } : {}) });
      return this.request<{ items: EventPayoutRequest[]; total: number; page: number }>(`/payout-requests?${query}`);
    },
    detail: (id: string) => this.request<EventPayoutRequest>(`/payout-requests/${id}`),
    decide: (id: string, data: { status: PayoutStatus; note?: string; paidAt?: string; paymentReference?: string; paymentCompleted?: boolean }) =>
      this.request<EventPayoutRequest>(`/payout-requests/${id}/status`, { method: 'POST', body: JSON.stringify(data) }),
  };

  resellerAdmin = {
    listResellers: async (): Promise<Reseller[]> =>
      this.request<Reseller[]>(`/admin/resellers`),

    createReseller: async (data: {
      businessName: string;
      email?: string;
      phoneNumber?: string;
      commissionPercent?: number | null;
    }): Promise<Reseller> =>
      this.request<Reseller>(`/admin/resellers`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getReseller: async (id: string): Promise<Reseller> =>
      this.request<Reseller>(`/admin/resellers/${id}`),

    updateReseller: async (
      id: string,
      patch: {
        commissionPercent?: number | null;
        status?: 'active' | 'suspended';
        businessName?: string;
        email?: string;
        phoneNumber?: string;
        isActive?: boolean;
        // Omit to leave an existing assignment alone; [] clears it back to
        // every event. The server rejects an id that names no real event.
        eventIds?: string[];
      }
    ): Promise<Reseller> =>
      this.request<Reseller>(`/admin/resellers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),

    listHubs: async (resellerId: string): Promise<ResellerHub[]> =>
      this.request<ResellerHub[]>(`/admin/resellers/${resellerId}/hubs`),

    createHub: async (
      resellerId: string,
      data: { name: string; location?: { city?: string; region?: string } }
    ): Promise<ResellerHub> =>
      this.request<ResellerHub>(`/admin/resellers/${resellerId}/hubs`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getHub: async (hubId: string): Promise<ResellerHub> =>
      this.request<ResellerHub>(`/admin/hubs/${hubId}`),

    getHubAnalytics: async (hubId: string, from?: string, to?: string): Promise<HubAnalytics> => {
      const qs = from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : '';
      return this.request<HubAnalytics>(`/admin/hubs/${hubId}/analytics${qs}`);
    },

    listOperators: async (hubId: string): Promise<ResellerOperator[]> =>
      this.request<ResellerOperator[]>(`/admin/hubs/${hubId}/operators`),

    createOperator: async (
      hubId: string,
      data: { fullName: string; phoneNumber?: string; email?: string; role: string; pin?: string }
    ): Promise<{ operator: { _id: string; fullName: string; loginCode: string; role: string }; loginCode: string; pin: string }> =>
      this.request(`/admin/hubs/${hubId}/operators`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    resetOperatorPin: async (operatorId: string, pin?: string): Promise<{ operatorId: string; pin: string }> =>
      this.request(`/admin/operators/${operatorId}/reset-pin`, {
        method: 'POST',
        body: JSON.stringify(pin ? { pin } : {}),
      }),

    getResellerSettlement: async (
      resellerId: string,
      from: string,
      to: string
    ): Promise<ResellerSettlementPreview> => {
      const query = new URLSearchParams({ from, to });
      return this.request<ResellerSettlementPreview>(
        `/admin/resellers/${resellerId}/settlement?${query.toString()}`
      );
    },

    closeResellerSettlement: async (
      resellerId: string,
      from: string,
      to: string
    ): Promise<ResellerSettlement> =>
      this.request<ResellerSettlement>(
        `/admin/resellers/${resellerId}/settlement/close`,
        {
          method: 'POST',
          body: JSON.stringify({ from, to }),
        }
      ),

    markResellerSettlementPaid: async (
      resellerId: string,
      settlementId: string,
      paymentReference?: string
    ): Promise<ResellerSettlement> =>
      this.request<ResellerSettlement>(
        `/admin/resellers/${resellerId}/settlement/${settlementId}/mark-paid`,
        {
          method: 'POST',
          body: JSON.stringify(paymentReference ? { paymentReference } : {}),
        }
      ),

    getVendorPayout: async (
      vendorId: string,
      from: string,
      to: string
    ): Promise<OrganizerPayoutPreview> => {
      const query = new URLSearchParams({ from, to });
      return this.request<OrganizerPayoutPreview>(
        `/admin/vendors/${vendorId}/payout?${query.toString()}`
      );
    },

    closeVendorPayout: async (
      vendorId: string,
      from: string,
      to: string
    ): Promise<OrganizerPayout> =>
      this.request<OrganizerPayout>(`/admin/vendors/${vendorId}/payout/close`, {
        method: 'POST',
        body: JSON.stringify({ from, to }),
      }),

    markVendorPayoutPaid: async (
      vendorId: string,
      payoutId: string,
      paymentReference?: string
    ): Promise<OrganizerPayout> =>
      this.request<OrganizerPayout>(
        `/admin/vendors/${vendorId}/payout/${payoutId}/mark-paid`,
        {
          method: 'POST',
          body: JSON.stringify(paymentReference ? { paymentReference } : {}),
        }
      ),

    // ── Reseller commission withdrawals ──
    listWithdrawals: async (resellerId: string): Promise<ResellerWithdrawal[]> =>
      this.request<ResellerWithdrawal[]>(`/admin/resellers/${resellerId}/withdrawals`),

    approveWithdrawal: async (id: string): Promise<ResellerWithdrawal> =>
      this.request<ResellerWithdrawal>(`/admin/withdrawals/${id}/approve`, { method: 'POST' }),

    markWithdrawalPaid: async (id: string, paymentReference?: string): Promise<ResellerWithdrawal> =>
      this.request<ResellerWithdrawal>(`/admin/withdrawals/${id}/mark-paid`, {
        method: 'POST',
        body: JSON.stringify(paymentReference ? { paymentReference } : {}),
      }),

    rejectWithdrawal: async (id: string, notes?: string): Promise<ResellerWithdrawal> =>
      this.request<ResellerWithdrawal>(`/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify(notes ? { notes } : {}),
      }),
  };

  // Gate Operators endpoints
  // Tags — the wallets behind the NFC tags at a cashless event. A tag's
  // identity on the wire is its walletId, never its UID: a UID can be unbound
  // and reissued to someone else, the wallet is what has continuity.
  tags = {
    summary: async (eventId: string): Promise<TagSummary> =>
      this.request<TagSummary>(`/tickets/events/${eventId}/tags/summary`),

    list: async (
      eventId: string,
      params: { limit?: number; cursor?: string; status?: TagStatus; q?: string; fundedOnly?: boolean } = {},
    ): Promise<{ tags: TagRow[]; hasMore: boolean; nextCursor: string | null }> => {
      const qs = new URLSearchParams();
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.cursor) qs.set('cursor', params.cursor);
      if (params.status) qs.set('status', params.status);
      if (params.fundedOnly !== undefined) qs.set('fundedOnly', String(params.fundedOnly));
      if (params.q) qs.set('q', params.q);
      const query = qs.toString();
      return this.request(`/tickets/events/${eventId}/tags${query ? `?${query}` : ''}`);
    },

    detail: async (eventId: string, walletId: string): Promise<TagDetail> =>
      this.request<TagDetail>(`/tickets/events/${eventId}/tags/${walletId}`),

    /**
     * Hand a registered tag to somebody who has no ticket: gives it a wallet of
     * its own so the cashier desk can load it. Idempotent — a second call
     * returns the same wallet with `created: false`, so pressing twice is safe.
     */
    issue: async (
      eventId: string,
      bandUid: string,
    ): Promise<{ bandUid: string; walletId: string; balance: number; created: boolean }> =>
      this.request(`/tickets/events/${eventId}/tags/issue`, {
        method: 'POST',
        body: JSON.stringify({ bandUid }),
      }),

    /**
     * The event's tag REGISTER — the physical tags this organizer has enrolled
     * into this show. Distinct from `list` above: that reads the wallets behind
     * tags already on someone's wrist; this is the pool of plastic allowed to
     * become one at all. A tag missing from here cannot be bound, so nothing
     * bought elsewhere works at the door.
     */
    registry: async (
      eventId: string,
      params: { status?: EventTagStatus; q?: string; limit?: number; skip?: number } = {},
    ): Promise<TagRegistry> => {
      const qs = new URLSearchParams();
      if (params.status) qs.set('status', params.status);
      if (params.q) qs.set('q', params.q);
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.skip) qs.set('skip', String(params.skip));
      const query = qs.toString();
      return this.request(`/tickets/events/${eventId}/tags/registry${query ? `?${query}` : ''}`);
    },

    /** Enrol ONE tag — the single-tap path. */
    register: async (eventId: string, bandUid: string): Promise<{
      bandUid: string;
      outcome: 'registered' | 'already_registered' | 'reactivated';
      counts: EventTagCounts;
    }> =>
      this.request(`/tickets/events/${eventId}/tags/registry`, {
        method: 'POST', body: JSON.stringify({ bandUid }),
      }),

    /** Enrol a whole tag order at once. Every line comes back accounted for. */
    registerMany: async (eventId: string, bandUids: string[]): Promise<BulkRegisterResult> =>
      this.request(`/tickets/events/${eventId}/tags/registry`, {
        method: 'POST', body: JSON.stringify({ bandUids }),
      }),

    /** Pull a tag out of circulation — damaged, lost, sold on. */
    retire: async (eventId: string, bandUid: string, reason?: string): Promise<{
      bandUid: string; status: EventTagStatus; counts: EventTagCounts;
    }> =>
      this.request(`/tickets/events/${eventId}/tags/registry/retire`, {
        method: 'POST', body: JSON.stringify({ bandUid, ...(reason ? { reason } : {}) }),
      }),

    /** The register desk's log — every tag registered at this event, newest first. */
    registrations: async (
      eventId: string,
      params: { limit?: number; cursor?: string; q?: string } = {},
    ): Promise<{ registrations: TagRegistrationRow[]; hasMore: boolean; nextCursor: string | null }> => {
      const qs = new URLSearchParams();
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.cursor) qs.set('cursor', params.cursor);
      if (params.q) qs.set('q', params.q);
      const query = qs.toString();
      return this.request(`/tickets/events/${eventId}/tags/registrations${query ? `?${query}` : ''}`);
    },

    deactivate: async (eventId: string, walletId: string, reason: string): Promise<{ walletId: string; bandUid: string | null }> =>
      this.request(`/tickets/events/${eventId}/tags/${walletId}/deactivate`, {
        method: 'POST', body: JSON.stringify({ reason }),
      }),

    reissue: async (eventId: string, walletId: string, bandUid: string): Promise<{ walletId: string; bandUid: string | null }> =>
      this.request(`/tickets/events/${eventId}/tags/${walletId}/reissue`, {
        method: 'POST', body: JSON.stringify({ bandUid }),
      }),

    // amount is integer cents; clientTxnId makes a double submit idempotent.
    quoteRefund: async (eventId: string, walletId: string, amount: number): Promise<{ amount: number; feeAmount: number; payoutAmount: number }> =>
      this.request(`/tickets/events/${eventId}/tags/${walletId}/refund`, { method: 'POST', body: JSON.stringify({ amount, quoteOnly: true }) }),

    refund: async (eventId: string, walletId: string, amount: number, clientTxnId: string, quotedPayoutAmount: number): Promise<{ walletId: string; balance: number }> =>
      this.request(`/tickets/events/${eventId}/tags/${walletId}/refund`, {
        method: 'POST', body: JSON.stringify({ amount, clientTxnId, quotedPayoutAmount }),
      }),
  };

  gateOperators = {
    revealPin: async (id: string): Promise<{ loginCode: string; pin: string }> =>
      this.request(`/tickets/gate-operators/${id}/reveal-pin`, { method: 'POST' }),

    delete: async (id: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/gate-operators/${id}`, { method: 'DELETE' }),

    update: async (id: string, data: { fullName: string; phoneNumber: string }): Promise<GateOperatorRow> =>
      this.request(`/tickets/gate-operators/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

    list: async (params?: { vendorId?: string; eventId?: string }): Promise<GateOperatorRow[]> => {
      const query = new URLSearchParams();
      if (params?.vendorId) query.set('vendorId', params.vendorId);
      if (params?.eventId) query.set('eventId', params.eventId);
      return this.request<GateOperatorRow[]>(`/tickets/gate-operators${query.size ? `?${query}` : ''}`);
    },

    create: async (data: {
      fullName: string;
      phoneNumber?: string;
      scope?: 'platform' | 'organizer';
      vendorId?: string;
      eventIds?: string[];
      /** Per-person capabilities on top of the role — see OPERATOR_GRANTS. */
      grants?: OperatorGrant[];
    }): Promise<IssuedGateCredentials> =>
      this.request<IssuedGateCredentials>(`/tickets/gate-operators`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    setGrants: async (id: string, grants: OperatorGrant[]): Promise<GateOperatorRow> =>
      this.request<GateOperatorRow>(`/tickets/gate-operators/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ grants }),
      }),

    setEvents: async (id: string, eventIds: string[]): Promise<GateOperatorRow> =>
      this.request<GateOperatorRow>(`/tickets/gate-operators/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ eventIds }),
      }),

    /** What this person did on the door — scans, admitted vs refused, tags registered. */
    activity: async (id: string, params: { eventId?: string; limit?: number } = {}): Promise<GateOperatorActivity> => {
      const qs = new URLSearchParams();
      if (params.eventId) qs.set('eventId', params.eventId);
      if (params.limit) qs.set('limit', String(params.limit));
      const query = qs.toString();
      return this.request<GateOperatorActivity>(`/tickets/gate-operators/${id}/activity${query ? `?${query}` : ''}`);
    },

    resetPin: async (id: string, pin?: string): Promise<{ operatorId: string; pin: string }> =>
      this.request<{ operatorId: string; pin: string }>(`/tickets/gate-operators/${id}/reset-pin`, {
        method: 'POST',
        body: JSON.stringify(pin ? { pin } : {}),
      }),

    setActive: async (id: string, isActive: boolean): Promise<GateOperatorRow> =>
      this.request<GateOperatorRow>(`/tickets/gate-operators/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),
  };

  // Cashiers — the organizer's in-venue money desk staff (top-up + cash-out).
  // A cashier belongs to exactly ONE event (immutable at the API), unlike
  // GateOperator/ResellerOperator's multi-event `eventIds` set.
  cashCollections = { report: (eventId: string) => this.request<CashControlReport>(`/tickets/events/${eventId}/cash-collections`) };

  cashiers = {
    revealPin: async (id: string): Promise<{ loginCode: string; pin: string }> =>
      this.request(`/tickets/cashiers/${id}/reveal-pin`, { method: 'POST' }),

    delete: async (id: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/cashiers/${id}`, { method: 'DELETE' }),

    update: async (id: string, data: { fullName: string; phoneNumber: string }): Promise<CashierRow> =>
      this.request(`/tickets/cashiers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

    /** Omit eventId for the unscoped list (super-admin platform page). */
    list: async (eventId?: string): Promise<CashierRow[]> =>
      this.request<CashierRow[]>(`/tickets/cashiers${eventId ? `?eventId=${eventId}` : ''}`),

    create: async (data: {
      fullName: string;
      phoneNumber?: string;
      scope?: 'platform' | 'organizer';
      vendorId?: string;
      /** Required for organizer scope; platform-scoped cashiers take none. */
      eventId?: string;
      grants?: OperatorGrant[];
    }): Promise<IssuedCashierCredentials> =>
      this.request<IssuedCashierCredentials>(`/tickets/cashiers`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    setGrants: async (id: string, grants: OperatorGrant[]): Promise<CashierRow> =>
      this.request<CashierRow>(`/tickets/cashiers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ grants }),
      }),

    resetPin: async (id: string, pin?: string): Promise<{ cashierId: string; pin: string }> =>
      this.request<{ cashierId: string; pin: string }>(`/tickets/cashiers/${id}/reset-pin`, {
        method: 'POST',
        body: JSON.stringify(pin ? { pin } : {}),
      }),

    setActive: async (id: string, isActive: boolean): Promise<CashierRow> =>
      this.request<CashierRow>(`/tickets/cashiers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),

    transactions: async (id: string, eventId?: string): Promise<CashierDetail> =>
      this.request<CashierDetail>(
        `/tickets/cashiers/${id}/transactions${eventId ? `?eventId=${eventId}` : ''}`,
      ),
  };

  // Waiters — the organizer's floor staff for ONE event (open a table, add
  // items). Unlike a cashier, a waiter always belongs to an organizer — there
  // is no platform scope — and settling a table (taking final payment) is a
  // separate grant, on for new waiters, changed per person via setGrants.
  waiters = {
    revealPin: async (id: string): Promise<{ loginCode: string; pin: string }> =>
      this.request(`/tickets/waiters/${id}/reveal-pin`, { method: 'POST' }),

    delete: async (id: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/waiters/${id}`, { method: 'DELETE' }),

    update: async (id: string, data: { fullName: string; phoneNumber: string }): Promise<WaiterRow> =>
      this.request(`/tickets/waiters/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

    list: async (eventId: string): Promise<WaiterRow[]> =>
      this.request<WaiterRow[]>(`/tickets/waiters?eventId=${eventId}`),

    create: async (data: {
      fullName: string;
      phoneNumber?: string;
      eventId: string;
      grants?: OperatorGrant[];
    }): Promise<IssuedWaiterCredentials> =>
      this.request<IssuedWaiterCredentials>(`/tickets/waiters`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    setGrants: async (id: string, grants: OperatorGrant[]): Promise<WaiterRow> =>
      this.request<WaiterRow>(`/tickets/waiters/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ grants }),
      }),

    setActive: async (id: string, isActive: boolean): Promise<WaiterRow> =>
      this.request<WaiterRow>(`/tickets/waiters/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),

    resetPin: async (id: string): Promise<{ pin: string }> =>
      this.request<{ pin: string }>(`/tickets/waiters/${id}/reset-pin`, {
        method: 'POST',
      }),
  };

  // Vendors (in-event merchants) — the stalls that charge bands. Scoped to one
  // event, or to the vendor's own venue.
  // A stall holds no credentials of its own (see MerchantOperator below) —
  // create/update just return the merchant record.
  merchants = {
    delete: async (id: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/merchants/${id}`, { method: 'DELETE' }),

    /** The stalls in one scope (event: ?eventId=; venue: the vendor's own). */
    list: async (scope: StockScope): Promise<MerchantRow[]> =>
      this.request<MerchantRow[]>(
        scope.kind === 'event' ? `${stallsBase(scope)}?eventId=${scope.eventId}` : stallsBase(scope),
      ),

    /** A venue stall never carries a commission — the API stores 0 regardless. */
    create: async (
      scope: StockScope,
      data: { name: string; commissionPercent?: number },
    ): Promise<{ merchant: MerchantRow }> =>
      this.request<{ merchant: MerchantRow }>(
        stallsBase(scope),
        {
          method: 'POST',
          body: JSON.stringify(scope.kind === 'event' ? { eventId: scope.eventId, ...data } : data),
        },
      ),

    update: async (
      scope: StockScope,
      id: string,
      data: { name?: string; commissionPercent?: number; isActive?: boolean },
    ): Promise<MerchantRow> =>
      this.request<MerchantRow>(
        `${stallsBase(scope)}/${id}`,
        { method: 'PATCH', body: JSON.stringify(data) },
      ),

    transactions: async (scope: StockScope, id: string, limit = 100): Promise<MerchantDetail> =>
      this.request<MerchantDetail>(
        `${stallsBase(scope)}/${id}/transactions?limit=${limit}`,
      ),
    menu: async (id: string): Promise<StallMenu> =>
      this.request<StallMenu>(`/tickets/merchants/${id}/menu`),
  };

  // MerchantOperators — the people who actually work a stall's till, each
  // with their own loginCode + PIN so a charge names a human (MANAGE_ACCESS;
  // ownership is enforced server-side off the stall's event, never the body).
  merchantOperators = {
    createMissingForEvent: async (eventId: string): Promise<{ created: number; existing: number; inactive: number; skipped: number }> =>
      this.request(`/tickets/events/${eventId}/stall-users`, { method: 'POST' }),

    revealPin: async (id: string): Promise<{ loginCode: string; pin: string }> =>
      this.request(`/tickets/merchant-operators/${id}/reveal-pin`, { method: 'POST' }),

    delete: async (id: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/merchant-operators/${id}`, { method: 'DELETE' }),

    list: async (scope: StockScope, merchantId: string): Promise<{ operators: MerchantOperatorRow[] }> =>
      this.request<{ operators: MerchantOperatorRow[] }>(
        `${stallsBase(scope)}/${merchantId}/operators`,
      ),

    create: async (
      scope: StockScope,
      merchantId: string,
      data: { fullName: string; phoneNumber?: string; grants?: OperatorGrant[] },
    ): Promise<IssuedMerchantOperatorCredentials> =>
      this.request<IssuedMerchantOperatorCredentials>(
        `${stallsBase(scope)}/${merchantId}/operators`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        },
      ),

    update: async (
      scope: StockScope,
      id: string,
      data: { fullName?: string; phoneNumber?: string; isActive?: boolean; grants?: OperatorGrant[] },
    ): Promise<{ operator: MerchantOperatorRow }> =>
      this.request<{ operator: MerchantOperatorRow }>(
        `${operatorsBase(scope)}/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(data),
        },
      ),

    resetPin: async (scope: StockScope, id: string): Promise<{ operatorId: string; pin: string }> =>
      this.request<{ operatorId: string; pin: string }>(
        `${operatorsBase(scope)}/${id}/reset-pin`,
        {
          method: 'POST',
        },
      ),
  };

  // Cashless STOCK management (Slices 1/3; MANAGE_STOCK, ownership server-side) —
  // product catalogue + per-bar stock ops for ONE event or the vendor's venue.
  stock = {
    listProducts: async (scope: StockScope): Promise<StockProductRow[]> =>
      this.request<StockProductRow[]>(`${stockBase(scope)}/products`),

    createProduct: async (scope: StockScope, data: NewProduct): Promise<StockProductRow> =>
      this.request<StockProductRow>(`${stockBase(scope)}/products`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateProduct: async (
      scope: StockScope,
      productId: string,
      data: UpdateProduct,
    ): Promise<StockProductRow> =>
      this.request<StockProductRow>(
        scope.kind === 'event' ? `/tickets/products/${productId}` : `/tickets/venue/products/${productId}`,
        {
          method: 'PATCH',
          body: JSON.stringify(data),
        },
      ),

    receive: async (
      scope: StockScope,
      data: { merchantId: string; productId: string; quantity: number; unit: 'unit' | 'pack'; note?: string },
    ): Promise<{ onHand: number; movementId: string }> =>
      this.request(`${stockBase(scope)}/stock/receive`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    /** productId → the stalls that carry it. Every product in the scope is a
     *  key; a product no stall carries maps to an empty array. */
    getAllocations: async (scope: StockScope): Promise<{ allocations: Record<string, string[]> }> =>
      this.request<{ allocations: Record<string, string[]> }>(
        `${stockBase(scope)}/stock/allocations`,
      ),

    setAllocations: async (
      scope: StockScope,
      data: { productId: string; merchantIds: string[] },
    ): Promise<{ allocated: string[] }> =>
      this.request<{ allocated: string[] }>(`${stockBase(scope)}/stock/allocations`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    transfer: async (
      scope: StockScope,
      data: { productId: string; fromMerchantId: string; toMerchantId: string; qty: number; note?: string },
    ): Promise<{ transferId: string; fromOnHand: number; toOnHand: number }> =>
      this.request(`${stockBase(scope)}/stock/transfer`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    recordCount: async (
      scope: StockScope,
      data: { merchantId: string; productId: string; countedOnHand: number; phase?: string },
    ): Promise<{ countId: string; expectedOnHand: number; countedOnHand: number; variance: number; onHand: number }> =>
      this.request(`${stockBase(scope)}/stock/count`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    setThreshold: async (
      scope: StockScope,
      data: { merchantId: string; productId: string; lowStockThreshold: number | null },
    ): Promise<{ merchantId: string; productId: string; lowStockThreshold: number | null }> =>
      this.request(`${stockBase(scope)}/stock/threshold`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    board: async (scope: StockScope): Promise<StockBoard> =>
      this.request<StockBoard>(`${stockBase(scope)}/stock/board`),

    /** A venue may pass a range (ISO instants); an event reconciles from its doors and ignores it. */
    reconciliation: async (scope: StockScope, range?: { from: string; to: string }): Promise<StockReconciliation> =>
      this.request<StockReconciliation>(`${stockBase(scope)}/stock/reconciliation${rangeQuery(scope, range)}`),

    /** The same reconciliation as a printable PDF — bytes, so it goes via `fetchPdf`. */
    reconciliationPdf: async (scope: StockScope, range?: { from: string; to: string }): Promise<Blob> =>
      this.fetchBlob(`${stockBase(scope)}/stock/reconciliation.pdf${rangeQuery(scope, range)}`, { method: 'GET' }),

    dashboard: async (scope: StockScope): Promise<StockDashboard> =>
      this.request<StockDashboard>(`${stockBase(scope)}/stock/dashboard`),

    movements: async (
      scope: StockScope,
      params: { productId?: string; merchantId?: string; cursor?: string; limit?: number } = {},
    ): Promise<StockMovementsPage> => {
      const q = new URLSearchParams();
      if (params.productId) q.set('productId', params.productId);
      if (params.merchantId) q.set('merchantId', params.merchantId);
      if (params.cursor) q.set('cursor', params.cursor);
      if (params.limit) q.set('limit', String(params.limit));
      const qs = q.toString();
      return this.request<StockMovementsPage>(
        `${stockBase(scope)}/stock/movements${qs ? `?${qs}` : ''}`,
      );
    },

    uploadProductImage: async (scope: StockScope, file: File): Promise<string> => {
      const formData = new FormData();
      appendImageUpload(formData, 'image', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(
        `${this.baseUrl}${scope.kind === 'event' ? `/media/events/${scope.eventId}/product` : '/media/venue/product'}`,
        {
          method: 'POST',
          headers: uploadHeaders,
          body: formData,
        },
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload product image');
      }

      const data = await response.json();
      return data.data.media.url;
    },
  };

  // Event Menu (MANAGE_MENU, ownership server-side) — bar/vendor preorder
  // catalogue + incoming preorders for ONE event.
  menu = {
    listItems: async (eventId: string): Promise<MenuItemRow[]> =>
      this.request<MenuItemRow[]>(`/tickets/events/${eventId}/menu-items`),

    createItem: async (eventId: string, data: NewMenuItem): Promise<MenuItemRow> =>
      this.request<MenuItemRow>(`/tickets/events/${eventId}/menu-items`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateItem: async (itemId: string, data: UpdateMenuItem): Promise<MenuItemRow> =>
      this.request<MenuItemRow>(`/tickets/menu-items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    deleteItem: async (itemId: string): Promise<{ deleted: boolean }> =>
      this.request(`/tickets/menu-items/${itemId}`, { method: 'DELETE' }),

    listOrders: async (eventId: string): Promise<MenuOrderRow[]> =>
      this.request<MenuOrderRow[]>(`/tickets/events/${eventId}/menu-orders`),

    updateOrderFulfillment: async (
      orderId: string,
      fulfillmentStatus: MenuOrderFulfillmentStatus,
    ): Promise<MenuOrderRow> =>
      this.request<MenuOrderRow>(`/tickets/menu-orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ fulfillmentStatus }),
      }),

    // Collection scanner: `orderId` here is the human/QR-facing code (the
    // MenuOrder.orderId the buyer's QR encodes), never the Mongo _id.
    scanOrder: async (orderId: string): Promise<MenuOrderRow> =>
      this.request<MenuOrderRow>('/tickets/menu-orders/scan', {
        method: 'POST',
        body: JSON.stringify({ orderId }),
      }),

    collectOrder: async (orderId: string): Promise<MenuOrderRow> =>
      this.request<MenuOrderRow>('/tickets/menu-orders/collect', {
        method: 'POST',
        body: JSON.stringify({ orderId }),
      }),
  };

  // Wristband design + batch-issue endpoints
  wristbands = {
    listDesigns: async (eventId: string): Promise<WristbandDesignDoc[]> =>
      this.request<WristbandDesignDoc[]>(`/tickets/wristband-designs?eventId=${eventId}`),

    createDesign: async (d: Omit<WristbandDesignDoc, '_id'>): Promise<WristbandDesignDoc> =>
      this.request<WristbandDesignDoc>(`/tickets/wristband-designs`, {
        method: 'POST',
        body: JSON.stringify(d),
      }),

    updateDesign: async (id: string, patch: Partial<WristbandDesignDoc>): Promise<WristbandDesignDoc> =>
      this.request<WristbandDesignDoc>(`/tickets/wristband-designs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      }),

    deleteDesign: async (id: string): Promise<void> =>
      this.request<void>(`/tickets/wristband-designs/${id}`, { method: 'DELETE' }),

    batchIssue: async (d: {
      eventId: string;
      ticketTypeId: string;
      quantity: number;
    }): Promise<{ tickets: { ticketId: string; ticketType: string }[] }> =>
      this.request<{ tickets: { ticketId: string; ticketType: string }[] }>(
        `/tickets/wristbands/batch-issue`,
        { method: 'POST', body: JSON.stringify(d) }
      ),

    listBatches: async (eventId: string): Promise<WristbandBatch[]> =>
      this.request<WristbandBatch[]>(`/tickets/wristbands/batches?eventId=${eventId}`),

    searchTickets: async (eventId: string, search = ''): Promise<PickerTicket[]> => {
      const query = new URLSearchParams({ eventId, ...(search ? { search } : {}) });
      return this.request<PickerTicket[]>(`/tickets/wristbands/tickets?${query.toString()}`);
    },

    // Bypasses this.request (multipart body) — mirrors events.uploadPoster's fetch/header/envelope pattern.
    uploadArtwork: async (eventId: string, file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      appendImageUpload(formData, 'artwork', file);

      const token = this.getToken();
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;
      if (APP_API_KEY) uploadHeaders['x-api-key'] = APP_API_KEY;
      const response = await fetch(`${this.baseUrl}/media/events/${eventId}/wristband`, {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(error.message || 'Failed to upload wristband artwork');
      }

      const data = await response.json();
      return data.data;
    },
  };

  // Community management endpoints (organizer/admin) — channels, announcements,
  // member moderation, and message pins. Mirrors the api's
  // channelAdmin/announcement/moderation controllers 1:1
  // (api/src/controllers/{channelAdmin,announcement,moderation}.controller.ts).
  // All require the vendor JWT + tickets:edit_event permission.
  community = {
    listChannels: async (eventId: string): Promise<ChannelAdminListView> =>
      this.request<ChannelAdminListView>(`/tickets/events/${eventId}/channels`),

    createChannel: async (
      eventId: string,
      data: { name: string; gated?: boolean; postPolicy?: ChannelPostPolicy }
    ): Promise<ChannelAdminView> =>
      this.request<ChannelAdminView>(`/tickets/events/${eventId}/channels`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateChannel: async (
      channelId: string,
      patch: { name?: string; gated?: boolean; postPolicy?: ChannelPostPolicy; archived?: boolean }
    ): Promise<ChannelAdminView> =>
      this.request<ChannelAdminView>(`/tickets/channels/${channelId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),

    // API field is `body` (community.validator.ts announcementSchema), not `text`.
    postAnnouncement: async (eventId: string, body: string): Promise<void> => {
      await this.request<void>(`/tickets/events/${eventId}/announcements`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
    },

    listMembers: async (
      communityId: string,
      params?: { before?: string; limit?: number }
    ): Promise<AdminMemberView[]> => {
      const query = new URLSearchParams();
      if (params?.before) query.append('before', params.before);
      if (params?.limit) query.append('limit', String(params.limit));
      const qs = query.toString();
      return this.request<AdminMemberView[]>(
        `/tickets/communities/${communityId}/members${qs ? `?${qs}` : ''}`
      );
    },

    muteMember: async (
      communityId: string,
      buyerId: string,
      minutes: number
    ): Promise<{ mutedUntil: string }> =>
      this.request(`/tickets/communities/${communityId}/members/${buyerId}/mute`, {
        method: 'POST',
        body: JSON.stringify({ minutes }),
      }),

    unmuteMember: async (communityId: string, buyerId: string): Promise<{ mutedUntil: null }> =>
      this.request(`/tickets/communities/${communityId}/members/${buyerId}/mute`, {
        method: 'DELETE',
      }),

    banMember: async (communityId: string, buyerId: string): Promise<{ banned: true }> =>
      this.request(`/tickets/communities/${communityId}/members/${buyerId}/ban`, {
        method: 'POST',
      }),

    unbanMember: async (communityId: string, buyerId: string): Promise<{ banned: false }> =>
      this.request(`/tickets/communities/${communityId}/members/${buyerId}/ban`, {
        method: 'DELETE',
      }),

    // Not surfaced in this task's UI (message panel deferred — see
    // task-6-report.md), but wired up for completeness so Task 8's message
    // views can call straight into these.
    pinMessage: async (messageId: string): Promise<{ pinned: true }> =>
      this.request(`/tickets/messages/${messageId}/pin`, { method: 'POST' }),

    unpinMessage: async (messageId: string): Promise<{ pinned: false }> =>
      this.request(`/tickets/messages/${messageId}/pin`, { method: 'DELETE' }),

    deleteMessage: async (messageId: string): Promise<{ deleted: true }> =>
      this.request(`/tickets/messages/${messageId}`, { method: 'DELETE' }),
  };

  // Platform social moderation queue (buyer-filed reports against messages/
  // buyers) — mirrors the api's ReportController/ReportService 1:1
  // (api/src/controllers/report.controller.ts, api/src/services/report.service.ts).
  // Requires the vendor JWT + requireSuperAdminOrPermission(tickets:moderate_social).
  reports = {
    list: async (params?: {
      status?: ReportStatus;
      before?: string;
      limit?: number;
    }): Promise<ReportAdminView[]> => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.before) query.append('before', params.before);
      if (params?.limit) query.append('limit', String(params.limit));
      const qs = query.toString();
      return this.request<ReportAdminView[]>(`/tickets/reports${qs ? `?${qs}` : ''}`);
    },

    resolve: async (
      reportId: string,
      body: { action: ReportResolveAction; note?: string }
    ): Promise<ReportAdminView> =>
      this.request<ReportAdminView>(`/tickets/reports/${reportId}/resolve`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  };

  // Organizer "update" composer (short video/image posts into the public
  // Discover feed). Mirrors the api's updates controller 1:1
  // (api/src/controllers/updates.controller.ts). init/finalize require the
  // vendor JWT; getPublic is the same read buyers use to poll transcode
  // status, reused here so the composer can poll without a separate route.
  updates = {
    // Requests a presigned R2 upload slot for the media file.
    init: async (data: {
      kind: 'video' | 'image';
      caption: string;
      eventId?: string;
      items: Array<{ ext: string; contentType: string; crop?: ImageUploadCrop }>;
    }): Promise<{ updateId: string; uploads: Array<{index: number; uploadUrl: string}> }> =>
      this.request<{ updateId: string; uploads: Array<{index: number; uploadUrl: string}> }>('/tickets/updates', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    // Uploads the raw file bytes straight to the presigned R2 URL. This is a
    // BARE fetch — no Authorization/x-api-key headers, those would break the
    // signed URL — so it deliberately does not go through this.request().
    uploadToR2: async (uploadUrl: string, file: File): Promise<void> => {
      const source = imageUploadSource(file).original;
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        body: source,
        headers: { 'Content-Type': source.type },
      });
      if (!response.ok) {
        throw new Error(`Failed to upload media (HTTP ${response.status})`);
      }
    },

    // Tells the api the R2 upload is complete. Images come back ready
    // immediately; videos come back with media.status === 'processing' while
    // the transcoder runs, and the caller polls getPublic until it settles.
    finalize: async (updateId: string): Promise<{ media: Array<{ status: string; error?: string }> }> =>
      this.request<{ media: Array<{ status: string; error?: string }> }>(
        `/tickets/updates/${updateId}/finalize`,
        { method: 'POST' }
      ),

    // Public read (same endpoint buyers use) — polled after finalize for
    // videos until media.status is 'ready' or 'failed'.
    getPublic: async (updateId: string): Promise<{ media: Array<{ status: string; error?: string }> }> =>
      this.request<{ media: Array<{ status: string; error?: string }> }>(`/public/updates/${updateId}`),
  };

  // Transport (bus) endpoints — mirrors the events group's style. List
  // endpoints return a bare array (controllers call ApiResponseUtil.success
  // with an array, not a paginated envelope), so this.request<T[]>(...)
  // resolves to the array directly after the `.data` unwrap.
  transport = {
    listVehicleTypes: async (): Promise<VehicleType[]> =>
      this.request<VehicleType[]>(`/tickets/transport/vehicle-types`),

    createVehicleType: async (data: VehicleTypeFormData): Promise<VehicleType> =>
      this.request<VehicleType>(`/tickets/transport/vehicle-types`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateVehicleType: async (
      id: string,
      data: Partial<VehicleTypeFormData>
    ): Promise<VehicleType> =>
      this.request<VehicleType>(`/tickets/transport/vehicle-types/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    deleteVehicleType: async (id: string): Promise<void> =>
      this.request<void>(`/tickets/transport/vehicle-types/${id}`, {
        method: 'DELETE',
      }),

    listRoutes: async (): Promise<TransportRoute[]> =>
      this.request<TransportRoute[]>(`/tickets/transport/routes`),

    createRoute: async (data: RouteFormData): Promise<TransportRoute> =>
      this.request<TransportRoute>(`/tickets/transport/routes`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateRoute: async (id: string, data: Partial<RouteFormData>): Promise<TransportRoute> =>
      this.request<TransportRoute>(`/tickets/transport/routes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    deleteRoute: async (id: string): Promise<void> =>
      this.request<void>(`/tickets/transport/routes/${id}`, {
        method: 'DELETE',
      }),

    listTrips: async (routeId?: string): Promise<Trip[]> =>
      this.request<Trip[]>(
        `/tickets/transport/trips${routeId ? `?routeId=${routeId}` : ''}`
      ),

    getTrip: async (id: string): Promise<TripDetail> =>
      this.request<TripDetail>(`/tickets/transport/trips/${id}`),

    createTrip: async (data: TripFormData): Promise<Trip> =>
      this.request<Trip>(`/tickets/transport/trips`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    updateTripStatus: async (id: string, status: TripStatus): Promise<Trip> =>
      this.request<Trip>(`/tickets/transport/trips/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),

    setReservedCount: async (id: string, reservedCount: number): Promise<Trip> =>
      this.request<Trip>(`/tickets/transport/trips/${id}/reserved-count`, {
        method: 'PATCH',
        body: JSON.stringify({ reservedCount }),
      }),

    listBookings: async (): Promise<TransportBooking[]> =>
      this.request<TransportBooking[]>(`/tickets/transport/bookings`),
  };

  // Vote endpoints — organizer dashboard's Vote tab (preview before
  // activation, genuine stats/results/song-suggestions once open, and
  // discussion moderation). See EventVoteTab.
  registration = {
    get: (id:string) => this.request<{form:RegistrationForm}>(`/tickets/events/${id}/registration-form`),
    save: (id:string,form:RegistrationForm) => this.request<RegistrationForm>(`/tickets/events/${id}/registration-form`, {method:'PUT',body:JSON.stringify(form)}),
    records: (id:string,page:number) => this.request<{form:RegistrationForm;total:number;page:number;tickets:Array<{ticketId:string;ticketType:string;status:string;registration:TicketRegistration}>;summary:Array<{_id:{field:string;value:string|number|boolean};count:number}>}>(`/tickets/events/${id}/registrations?page=${page}`),
    export: (id:string) => this.request<{csv:string}>(`/tickets/events/${id}/registrations/export`),
  };

  vote = {
    saveQuestions: async (eventId: string, questions: VotePreview['settings']): Promise<VotePreview> => {
      return this.request<VotePreview>(`/tickets/events/${eventId}/vote/questions`, { method: 'PUT', body: JSON.stringify({ questions }) });
    },
    getPreview: async (eventId: string): Promise<VotePreview> => {
      return this.request<VotePreview>(`/tickets/events/${eventId}/vote/preview`);
    },

    getSummary: async (eventId: string): Promise<VoteSummary> => {
      return this.request<VoteSummary>(`/tickets/events/${eventId}/vote/summary`);
    },

    getComments: async (questionId: string): Promise<{ comments: VoteComment[] }> => {
      return this.request<{ comments: VoteComment[] }>(`/tickets/vote-questions/${questionId}/comments`);
    },

    removeComment: async (commentId: string): Promise<{ removed: boolean }> => {
      return this.request<{ removed: boolean }>(`/tickets/vote-comments/${commentId}`, {
        method: 'DELETE',
      });
    },
  };

  coupons = {
    list: (eventId: string, page = 1) => this.request<{ coupons: EventCoupon[]; total: number; page: number }>(`/tickets/events/${eventId}/coupons?page=${page}`),
    create: (eventId: string, input: CreateCouponsInput) => this.request<{ coupons: EventCoupon[] }>(`/tickets/events/${eventId}/coupons`, { method: 'POST', body: JSON.stringify(input) }),
    disable: (eventId: string, couponId: string) => this.request(`/tickets/events/${eventId}/coupons/${couponId}/disable`, { method: 'POST' }),
  };

  // Share&Earn endpoints — organizer dashboard (spec §1/§10). See EventShareEarnTab.
  shareEarn = {
    getCampaign: async (eventId: string): Promise<{ campaign: ShareEarnCampaign | null }> => {
      return this.request<{ campaign: ShareEarnCampaign | null }>(`/tickets/events/${eventId}/share-earn/campaign`);
    },

    saveCampaign: async (eventId: string, draft: ShareEarnCampaignDraft): Promise<{ campaign: ShareEarnCampaign }> => {
      return this.request<{ campaign: ShareEarnCampaign }>(`/tickets/events/${eventId}/share-earn/campaign`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
    },

    activate: async (eventId: string): Promise<{ campaign: ShareEarnCampaign }> => {
      return this.request<{ campaign: ShareEarnCampaign }>(`/tickets/events/${eventId}/share-earn/campaign/activate`, { method: 'POST' });
    },

    pause: async (eventId: string): Promise<{ campaign: ShareEarnCampaign }> => {
      return this.request<{ campaign: ShareEarnCampaign }>(`/tickets/events/${eventId}/share-earn/campaign/pause`, { method: 'POST' });
    },

    close: async (eventId: string): Promise<{ campaign: ShareEarnCampaign }> => {
      return this.request<{ campaign: ShareEarnCampaign }>(`/tickets/events/${eventId}/share-earn/campaign/close`, { method: 'POST' });
    },

    setRegistrationsPaused: async (eventId: string, paused: boolean): Promise<{ campaign: ShareEarnCampaign }> => {
      return this.request<{ campaign: ShareEarnCampaign }>(`/tickets/events/${eventId}/share-earn/campaign/registrations`, {
        method: 'POST',
        body: JSON.stringify({ paused }),
      });
    },

    getDashboard: async (eventId: string): Promise<ShareEarnDashboard> => {
      return this.request<ShareEarnDashboard>(`/tickets/events/${eventId}/share-earn/dashboard`);
    },

    getPromoters: async (eventId: string, page = 1, limit = 50): Promise<ShareEarnPromotersPage> => {
      return this.request<ShareEarnPromotersPage>(`/tickets/events/${eventId}/share-earn/promoters?page=${page}&limit=${limit}`);
    },

    getFlaggedReferrals: async (eventId: string): Promise<{ referrals: ShareEarnFlaggedReferral[] }> => {
      return this.request<{ referrals: ShareEarnFlaggedReferral[] }>(`/tickets/events/${eventId}/share-earn/referrals/flagged`);
    },

    reviewReferral: async (eventId: string, referralId: string, action: 'approve' | 'disqualify', reason?: string): Promise<void> => {
      await this.request(`/tickets/events/${eventId}/share-earn/referrals/${referralId}/review`, {
        method: 'POST',
        body: JSON.stringify({ action, reason }),
      });
    },

    confirmReward: async (eventId: string, rewardId: string): Promise<void> => {
      await this.request(`/tickets/events/${eventId}/share-earn/rewards/${rewardId}/confirm`, { method: 'POST' });
    },

    exportCsv: async (eventId: string, eventName: string): Promise<void> => {
      const url = `${this.baseUrl}/tickets/events/${eventId}/share-earn/export.csv`;
      const headers: Record<string, string> = {};
      if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
      if (APP_API_KEY) headers['x-api-key'] = APP_API_KEY;

      const response = await fetch(url, { headers });
      if (!response.ok) throw new Error('Failed to export Share&Earn report');

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `share-earn-${eventName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    },
  };

  // Export endpoints
  exports = {
    exportSalesCSV: async (params?: SalesQueryParams): Promise<void> => {
      const query = new URLSearchParams();
      if (params?.eventId) query.append('eventId', params.eventId);
      if (params?.paymentMethod) query.append('paymentMethod', params.paymentMethod);
      // paymentStatus + channel were dropped here, so an export taken while the
      // table was filtered returned rows the table had excluded. The API applies
      // paymentStatus for super-admins only; organizers stay locked to
      // completed sales whatever is sent.
      if (params?.paymentStatus) query.append('paymentStatus', params.paymentStatus);
      if (params?.channel) query.append('channel', params.channel);
      if (params?.startDate) query.append('startDate', params.startDate);
      if (params?.endDate) query.append('endDate', params.endDate);
      // `page`/`limit` are deliberately NOT forwarded: the CSV is the whole
      // result set, not the page on screen.

      await this.downloadStatement(`/tickets/export/sales?${query}`, `sales-export-${new Date().toISOString().split('T')[0]}.csv`);
    },
  };

  async downloadStatement(endpoint: string, filename: string): Promise<void> {
    const blob = await this.fetchBlob(endpoint, { method: 'GET' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    try { link.click(); }
    finally { link.remove(); window.URL.revokeObjectURL(url); }
  }

  // PDF endpoints return bytes, not JSON, so they bypass `request` (which
  // parses JSON and unwraps the `{success, message, data}` envelope) and
  // read the body as a Blob via `fetchBlob` instead.
  ticketDocs = {
    ticketPdfBytes: async (ticketId: string): Promise<Blob> =>
      this.fetchBlob(`/tickets/${ticketId}/pdf/download`, { method: 'GET' }),

    ticketBundlePdf: async (ticketIds: string[]): Promise<Blob> =>
      this.fetchBlob('/tickets/pdf-bundle', {
        method: 'POST',
        body: JSON.stringify({ ticketIds }),
      }),
  };

  /** Same 401-expired-token detection `request()` uses (around line 144),
   *  factored out so `fetchBlob` can share the decision without touching
   *  `request()` itself: expired-token message, not the auth endpoints
   *  (which would recurse), and a refresh token actually on hand to try. */
  private isExpiredTokenResponse(endpoint: string, status: number, errorMessage: string): boolean {
    return (
      status === 401 &&
      (errorMessage.includes('Token has expired') || errorMessage.includes('expired')) &&
      !endpoint.includes('/tickets/auth/refresh') &&
      !endpoint.includes('/tickets/auth/login') &&
      !endpoint.includes('/tickets/auth/logout') &&
      !!this.getRefreshToken()
    );
  }

  private async fetchBlob(endpoint: string, options: RequestInit, isRetry = false): Promise<Blob> {
    const token = this.getToken();
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(APP_API_KEY ? { 'x-api-key': APP_API_KEY } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers as Record<string, string>),
      },
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
      const errorMessage = err.message || `HTTP ${response.status}`;

      // Mirror `request()`'s transparent refresh-and-retry (see around line
      // 144) so PDF download/bundle doesn't hard-fail just because it's the
      // one call site that bypasses `request()` to read a Blob instead of
      // JSON. Retried exactly once — `isRetry` blocks a second attempt even
      // if the freshly-refreshed token is somehow rejected again.
      if (!isRetry && this.isExpiredTokenResponse(endpoint, response.status, errorMessage)) {
        try {
          await this.handleTokenRefresh();
          return this.fetchBlob(endpoint, options, true);
        } catch {
          throw new Error('Session expired. Please log in again.');
        }
      }

      throw new Error(errorMessage);
    }
    return response.blob();
  }
}

export interface ResellerWithdrawal {
  _id: string;
  resellerId: string;
  amount: number;
  status: 'requested' | 'approved' | 'paid' | 'rejected';
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  paidAt?: string;
  paymentReference?: string;
  notes?: string;
  createdAt: string;
}

/** Which operator population a grant can be held by. A grant means nothing to
 *  a population it isn't listed for — the API's namespace maps agree. */
export type OperatorPopulation = 'gate' | 'cashier' | 'merchant' | 'waiter';

/**
 * Per-person capabilities an organizer can grant to an operator, on top of
 * whatever their role already carries. Mirrors OperatorGrant in the API; the
 * server drops any value it doesn't recognise.
 */
export type OperatorGrant =
  | 'topup_cash'
  | 'topup_card'
  | 'topup_deltapay'
  | 'topup_mobile_money'
  | 'withdraw_cash'
  | 'collect_cash'
  | 'issue_tags'
  | 'manage_stock'
  | 'settle_tables'
  | 'manage_all_tables';

export const OPERATOR_GRANT_LABELS: Record<
  OperatorGrant,
  { label: string; hint: string; appliesTo: OperatorPopulation[] }
> = {
  topup_cash: { label: 'Reload bands with cash', hint: 'Accept notes / coins and record cash reloads', appliesTo: ['cashier'] },
  topup_card: { label: 'Reload bands with card / POS', hint: 'Record payments approved on the separate card machine', appliesTo: ['cashier'] },
  topup_deltapay: { label: 'Reload bands with DeltaPay', hint: 'Record DeltaPay payments confirmed on a separate device', appliesTo: ['cashier'] },
  topup_mobile_money: { label: 'Reload bands with Mobile Money', hint: 'Record Mobile Money payments confirmed on a separate device', appliesTo: ['cashier'] },
  withdraw_cash: { label: 'Withdraw cash from bands', hint: 'Debit the band and hand cash back to the customer', appliesTo: ['cashier'] },
  collect_cash: { label: 'Collects cash from cashiers', hint: 'Record cash pickups; the cashier must confirm each handover in the POS', appliesTo: ['cashier'] },
  issue_tags: {
    label: 'Works the Register desk',
    hint: 'Register your tags to an event, and bind one to an attendee\'s ticket',
    appliesTo: ['gate', 'cashier'],
  },
  manage_stock: {
    label: 'Controls this stall\'s stock',
    hint: 'Receive deliveries, write off breakage, and move stock to another stall from the handheld',
    appliesTo: ['merchant'],
  },
  settle_tables: {
    // Granted to new waiters by default; it can be removed per person. A
    // waiter can still open a table and add items without it,
    // but only someone with this grant may take final payment and close the
    // table out — the API refuses a settle attempt without it.
    label: 'Can settle tables',
    hint: 'Take final payment and close out a table at the end of service',
    appliesTo: ['waiter'],
  },
  manage_all_tables: {
    // The shift lead. A waiter is otherwise scoped to the tables they opened
    // — nobody settles a tab they never served, and the takings stay
    // attributable — but somebody has to be able to close a table whose
    // waiter has gone off shift, and that somebody holds this.
    label: 'Works the whole floor',
    hint: 'See and close any table at this event, not only their own — for a shift lead',
    appliesTo: ['waiter'],
  },
};

// ── The event's tag register (which physical tags may be used at this event) ──
export type EventTagStatus = 'active' | 'retired';

export interface EventTagCounts {
  active: number;
  retired: number;
  total: number;
}

export interface EventTagRow {
  bandUid: string;
  status: EventTagStatus;
  registeredAt: string;
  /** Resolved name of whoever enrolled it, or 'Unknown'. */
  registeredBy: string;
  retiredAt: string | null;
  retiredReason: string | null;
}

export interface TagRegistry {
  tags: EventTagRow[];
  total: number;
  counts: EventTagCounts;
}

export interface BulkRegisterResult {
  registered: string[];
  alreadyRegistered: string[];
  reactivated: string[];
  /** Lines the server refused, each with why — never silently dropped. */
  rejected: Array<{ bandUid: string; reason: string }>;
}
// ── Tags (the wallets behind an event's NFC tags) ──────────────────────────
export type TagStatus = 'active' | 'unbound' | 'frozen' | 'closed';

export interface TagSummary {
  tagsInUse: number;
  activeTags: number;
  unboundTags: number;
  balanceOutstanding: number;
  cashFundedOutstanding: number;
  averageBalance: number;
}

export interface TagRow {
  walletId: string;
  bandUid: string | null;
  status: TagStatus;
  balance: number;
  cashFundedBalance: number;
  holder: { name: string | null; phone: string | null; ticketCode: string | null };
}

export interface TagBinding {
  bandUid: string;
  boundAt: string;
  boundBy: string | null;
  unboundAt: string | null;
  unboundReason: string | null;
}

export interface TagMovement {
  feeAmount?: number;
  payoutAmount?: number;
  purchaseChargeAmount?: number;
  kind: 'topup' | 'spend' | 'cashout' | 'reversal';
  amount: number;
  at: string;
  label: string;
}

export type TagDetail = TagRow & { bindings: TagBinding[]; movements: TagMovement[] };

/** One tag handed to one attendee, as the register desk recorded it. */
export interface TagRegistrationRow {
  bandUid: string;
  walletId: string;
  at: string;
  /** Set once the tag was released — reported lost, or reissued onto another. */
  releasedAt: string | null;
  balance: number;
  registeredBy: string;
  holder: { name: string | null; phone: string | null; ticketCode: string | null };
}

export interface OperatorScanRow {
  id: string;
  at: string;
  eventId: string;
  eventName: string;
  result: string;
  isValid: boolean;
  ticketCode: string | null;
  holderName: string | null;
}

export interface GateOperatorActivity {
  operator: GateOperatorRow;
  summary: {
    scans: number;
    admitted: number;
    /** Everything the scanner turned away: duplicates, wrong event, cancelled. */
    refused: number;
    tagsRegistered: number;
    firstScanAt: string | null;
    lastScanAt: string | null;
  };
  byEvent: Array<{
    eventId: string; eventName: string; scans: number; admitted: number; refused: number; lastScanAt: string | null;
  }>;
  recent: OperatorScanRow[];
  registrations: Array<{
    bandUid: string; walletId: string; at: string; releasedAt: string | null;
    balance: number; holderName: string | null; ticketCode: string | null;
  }>;
}

export interface GateOperatorRow {
  _id: string;
  fullName: string;
  phoneNumber?: string;
  scope: 'platform' | 'organizer';
  vendorId?: string | null;
  /** Events this person may work. EMPTY = every event of their organizer. */
  eventIds: string[];
  isActive: boolean;
  loginCode: string;
  grants?: OperatorGrant[];
  createdAt: string;
}

export interface IssuedGateCredentials {
  operator: GateOperatorRow;
  loginCode: string;
  pin: string;
}

// ── Cashiers (organizer money desk) ────────────────────────────────────────
export interface CashierRow {
  _id: string;
  fullName: string;
  phoneNumber?: string;
  scope: 'platform' | 'organizer';
  vendorId?: string | null;
  /** The single event this cashier works. Unset only for platform scope. Immutable. */
  eventId?: string | null;
  isActive: boolean;
  loginCode: string;
  grants?: OperatorGrant[];
  createdAt: string;
}

export interface IssuedCashierCredentials {
  cashier: CashierRow;
  loginCode: string;
  pin: string;
}

export interface CashierDeskTxn {
  id: string;
  type: 'topup' | 'withdrawal';
  method: DeskTopupMethod;
  amount: number; // cents
  status: string;
  at: string; // ISO
}

export interface CashierDetail {
  cashier: CashierRow;
  transactions: CashierDeskTxn[];
  summary: DeskTopupTotals & { toppedUp: number; withdrawn: number; net: number; count: number };
}

// ── Waiters (organizer floor staff) ────────────────────────────────────────
// Unlike a cashier, a waiter always belongs to an organizer's event — there is
// no platform scope and eventId is required and immutable at the API.
export interface WaiterRow {
  _id: string;
  fullName: string;
  phoneNumber?: string;
  vendorId?: string | null;
  eventId: string;
  isActive: boolean;
  loginCode: string;
  grants?: OperatorGrant[];
  createdAt: string;
}

export interface IssuedWaiterCredentials {
  waiter: WaiterRow;
  loginCode: string;
  pin: string;
}

/** One stall's handover on one table — see ITableFulfilment server-side. */
export interface TableFulfilmentRow {
  merchantId: string;
  status: 'paid' | 'handed_out' | 'collected';
  handedOutAt?: string;
  handedOutBy?: string;
  acceptedAt?: string;
  acceptedBy?: string;
}

export interface TableLineRow {
  _id: string;
  merchantId: string;
  productId: string;
  name: string;
  unitPrice: number;
  qty: number;
  addedBy: string;
  addedAt: string;
}

export interface EventTableRow {
  _id: string;
  label: string;
  status: 'open' | 'settled' | 'voided';
  openedBy: string;
  items: TableLineRow[];
  subtotal: number;
  /** Empty until the table is settled — there is no handover before the money. */
  fulfilment?: TableFulfilmentRow[];
  settledAt?: string;
  voidedAt?: string;
  voidReason?: string;
  createdAt: string;
}

/**
 * Tables split by status, with the money each split is worth.
 *
 * Split server-side rather than handed over as one list and grouped here, so
 * the totals an organizer reads are the API's arithmetic and not the
 * dashboard's — the two must never be able to disagree about the night's take.
 */
export interface EventTablesReport {
  open: EventTableRow[];
  settled: EventTableRow[];
  voided: EventTableRow[];
  totals: { openValue: number; settledValue: number; voidedValue: number };
}

// ── Vendors (in-event merchants) ───────────────────────────────────────────
// A stall (Merchant) holds no credentials of its own — the people who work
// its till are MerchantOperators (below), each with their own loginCode+PIN.
export interface MerchantRow {
  _id: string;
  name: string;
  eventId: string;
  commissionPercent: number;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface MerchantOperatorRow {
  _id: string;
  fullName: string;
  phoneNumber?: string;
  merchantId: string;
  eventId: string;
  loginCode: string;
  isActive: boolean;
  /** Per-person capability grants. Optional: rows created before the field
   *  existed come back without it, and `?? []` is the correct read. */
  grants?: OperatorGrant[];
  lastLoginAt?: string;
  createdAt: string;
}

export interface IssuedMerchantOperatorCredentials {
  operator: MerchantOperatorRow;
  loginCode: string;
  pin: string;
}

// ---- Cashless stock (Slices 4/6) — mirror the API payloads exactly ----
export type StockStatus = 'in_stock' | 'low' | 'sold_out' | 'UNTRACKED';

export interface ProductCategoryOption {
  value: string;
  label: string;
}
/** The ProductCategory enum values (api/src/interfaces/stock.interface.ts). */
export const PRODUCT_CATEGORIES: ProductCategoryOption[] = [
  { value: 'beer', label: 'Beer' },
  { value: 'spirits', label: 'Spirits' },
  { value: 'wine', label: 'Wine' },
  { value: 'soft_drink', label: 'Soft drink' },
  { value: 'water', label: 'Water' },
  { value: 'food', label: 'Food' },
  { value: 'merch', label: 'Merch' },
  { value: 'cigarettes', label: 'Cigarettes' },
  { value: 'other', label: 'Other' },
];

export interface StockProductRow {
  stockTracked?: boolean;
  _id: string;
  eventId: string;
  name: string;
  category: string;
  price: number; // ZAR cents, per base unit
  barcode?: string | null;
  unitLabel: string;
  unitsPerPack?: number | null;
  packLabel?: string | null;
  imageUrl?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NewProduct {
  stockTracked?: boolean;
  name: string;
  category: string;
  price: number; // ZAR cents
  barcode?: string;
  unitLabel?: string;
  unitsPerPack?: number;
  packLabel?: string;
  imageUrl?: string;
}

/**
 * The edit payload — like NewProduct but the optional fields accept `null` so an
 * organiser can CLEAR a barcode/pack size (the API's updateProductSchema allows
 * null; omitting the key would leave the old value, a silent no-op).
 */
export interface UpdateProduct {
  name?: string;
  category?: string;
  price?: number;
  barcode?: string | null;
  unitLabel?: string;
  unitsPerPack?: number | null;
  packLabel?: string | null;
  imageUrl?: string | null;
  active?: boolean;
}

// ---- Event Menu (bar/vendor preorder catalogue) — mirror the API payloads ----
export type MenuSection = 'bar' | 'vendor';

export const MENU_SECTIONS: { value: MenuSection; label: string }[] = [
  { value: 'bar', label: 'Bar menu' },
  { value: 'vendor', label: 'Vendors menu' },
];

export interface MenuItemRow {
  _id: string;
  eventId: string;
  section: MenuSection;
  vendorName?: string | null;
  category: string;
  name: string;
  description?: string | null;
  price: number; // integer minor units (cents)
  imageUrl?: string | null;
  active: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewMenuItem {
  section: MenuSection;
  vendorName?: string;
  category: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  displayOrder?: number;
}

export interface UpdateMenuItem {
  section?: MenuSection;
  vendorName?: string | null;
  category?: string;
  name?: string;
  description?: string | null;
  price?: number;
  imageUrl?: string | null;
  active?: boolean;
  displayOrder?: number;
}

export type MenuOrderFulfillmentStatus = 'new' | 'preparing' | 'ready' | 'collected' | 'cancelled';
export type MenuOrderPaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface MenuOrderLineItem {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface MenuOrderRow {
  _id: string;
  orderId: string;
  eventId: string;
  buyerId: string;
  buyerName?: string;
  buyerPhone?: string;
  items: MenuOrderLineItem[];
  subtotal: number;
  serviceFeeAmount: number;
  amountCharged: number;
  paymentMethod: string;
  paymentStatus: MenuOrderPaymentStatus;
  fulfillmentStatus: MenuOrderFulfillmentStatus;
  notes?: string;
  paidAt?: string;
  collectedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const MENU_ORDER_FULFILLMENT_LABELS: Record<MenuOrderFulfillmentStatus, string> = {
  new: 'New',
  preparing: 'Preparing',
  ready: 'Ready',
  collected: 'Collected',
  cancelled: 'Cancelled',
};

export interface StockBoardBarRow {
  stockTracked?: boolean;
  merchantId: string;
  merchantName: string;
  productId: string;
  productName: string;
  category: string;
  onHand: number;
  /** Units rung up on itemised charges; un-itemised taps carry no product line. */
  unitsSold: number;
  /** What those units took, in cents. */
  revenue: number;
  lowStockThreshold: number | null;
  status: StockStatus;
}
export interface StockBoardProductRow {
  stockTracked?: boolean;
  productId: string;
  productName: string;
  category: string;
  totalOnHand: number;
  unitsSold: number;
  revenue: number;
  status: StockStatus;
}
export interface StockBoard {
  /** Exactly one: the event, or the venue. */
  event?: { id: string; name: string };
  venue?: { id: string; name: string };
  perBar: StockBoardBarRow[];
  byProduct: StockBoardProductRow[];
}

export interface ReconRow {
  stockTracked?: boolean;
  merchantId?: string;
  merchantName?: string;
  productId: string;
  productName: string;
  opening: number;
  added: number;
  transferIn: number;
  transferOut: number;
  sold: number;
  countAdjust: number;
  spoilage: number;
  manual: number;
  expectedClosing: number;
  physicalCount: number | null;
  variance: number | null;
  regularUnits: number;
  specialUnits: number;
  specialBundles: number;
  unclassifiedUnits: number;
  refundedNotRestockedUnits: number;
  regularValue: number;
  discountAmount: number;
  salesRevenue: number;
}
export interface StockReconciliation {
  /** Exactly one: the event, or the venue. */
  event?: { id: string; name: string; currency: 'SZL' | 'ZAR' };
  venue?: { id: string; name: string; currency: 'SZL' | 'ZAR' };
  perBar: ReconRow[];
  byProduct: ReconRow[];
  total: Omit<ReconRow, 'merchantId' | 'merchantName' | 'productId' | 'productName'>;
}

export interface StockDashboard {
  /** Exactly one: the event, or the venue. */
  event?: { id: string; name: string };
  venue?: { id: string; name: string };
  revenueByProduct: { productId: string; productName: string; revenue: number; units: number }[];
  bestSellers: { productId: string; productName: string; revenue: number; units: number }[];
  salesByBar: { merchantId: string; merchantName: string; gross: number; fee: number; net: number; count: number }[];
  salesByEmployee: { staffName: string | null; label: string; gross: number; count: number }[];
  itemisedSplit: { itemised: { gross: number; count: number }; unitemised: { gross: number; count: number } };
  peakTimes: { hour: number; units: number }[];
  variances: { merchantId: string; merchantName: string; productId: string; productName: string; variance: number }[];
  totalShrinkageUnits: number;
  predictedStockOut: { merchantId: string; merchantName: string; productId: string; productName: string; onHand: number; ratePerMin: number; minutesToStockOut: number }[];
  noRecentSales: number;
}

export interface StockMovementRow {
  id: string;
  at: string;
  merchantId: string;
  merchantName: string;
  productId: string;
  productName: string;
  delta: number;
  reason: string;
  balanceAfter: number;
  refType: string | null;
  refId: string | null;
  byType: string;
  by: string;
  /** The person, when one is knowable: the stall operator's name for
   *  byType 'Merchant'. Null for organizer/platform rows, whose `by` is a
   *  vendor id rather than a human. */
  byName: string | null;
  note: string | null;
}
export interface StockMovementsPage {
  movements: StockMovementRow[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface MerchantChargeTxn {
  id: string;
  amount: number; // cents
  purchaseChargeAmount: number;
  fee: number;
  netAmount: number;
  bandUid: string;
  status: string;
  createdAt: string; // ISO
}

export interface MerchantDetail {
  merchant: MerchantRow;
  /** Exactly one: the stall's event, or its venue. */
  event?: { id: string; name: string };
  venue?: { id: string; name: string };
  transactions: MerchantChargeTxn[];
  summary: { totalCharged: number; totalNet: number; totalFee: number; count: number };
}

export interface StallMenu {
  merchantId: string;
  event: { id: string; name: string; currency: 'SZL' | 'ZAR' };
  products: {
    productId: string;
    name: string;
    price: number;
    category: string;
    status: 'in_stock' | 'low' | 'sold_out' | 'untracked';
    onHand: number;
    unitLabel: string;
    bundlePrice: { quantity: number; price: number } | null;
  }[];
}

export interface WristbandBatch {
  _id: string;
  saleId: string;
  quantity: number;
  soldAt: string;
  ticketType: string;
  tickets: { ticketId: string; status: string }[];
}

export interface PickerTicket {
  ticketId: string;
  ticketType: string;
  customerName?: string;
  customerPhone?: string;
  status: string;
}

// ── Community management types ──
// Mirror api/src/services/channelAdmin.service.ts and
// api/src/services/moderation.service.ts view shapes exactly.

export type ChannelPostPolicy = 'all' | 'organizer';

export interface ChannelAdminView {
  id: string;
  name: string;
  slug: string;
  gated: boolean;
  postPolicy: ChannelPostPolicy;
  archived: boolean;
  isDefault: boolean;
  createdAt: string;
}

export interface ChannelAdminListView {
  communityId: string;
  channels: ChannelAdminView[];
}

export interface AdminMemberView {
  id: string;
  username: string | null;
  name: string | null;
  avatarUrl: string | null;
  role: 'member' | 'moderator' | 'organizer';
  ticketVerified: boolean;
  mutedUntil: string | null;
  bannedAt: string | null;
  joinedAt: string;
  cursor: string;
}

// ── Platform report queue types ──
// Mirror api/src/services/report.service.ts's ReportAdminView/
// ReportAdminMessageView shapes exactly (toAdminView), and
// api/src/utils/buyerSummary.util.ts's BuyerSummary. Pagination has no
// separate `cursor` field like AdminMemberView — the `before` cursor for the
// next page is a report's own `id` (the service sorts/paginates by `_id`).

export type ReportTargetType = 'message' | 'buyer';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type ReportResolveAction = 'delete_message' | 'suspend_buyer' | 'unsuspend_buyer' | 'dismiss';

export interface ReportBuyerSummary {
  id: string;
  username: string | null;
  name: string | null;
  avatarUrl: string | null;
}

// Admin-only message context — the body is UNMASKED even when the message
// was already soft-deleted (admins need it as evidence). Never reuse this
// shape for a buyer-facing read.
export interface ReportAdminMessageView {
  id: string;
  channelId: string;
  body: string;
  deleted: boolean;
  senderId: string | null;
  createdAt: string;
  channelName: string | null;
  communityId: string | null;
  eventId: string | null;
  eventName: string | null;
}

export interface ReportAdminView {
  id: string;
  targetType: ReportTargetType;
  reason: string;
  status: ReportStatus;
  reporter: ReportBuyerSummary;
  message: ReportAdminMessageView | null;
  targetBuyer: ReportBuyerSummary | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
}

export const apiClient = new ApiClient(API_BASE_URL);

export interface CashCollectionRow {
  _id: string; eventId: string; cashierId: string; collectorId: string;
  cashierName: string; collectorName: string; amount: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  createdAt: string; resolvedAt?: string; resolvedBy?: string;
}
export interface CashControlReport extends DeskTopupTotals {
  currency: 'SZL' | 'ZAR'; cashOnHand: number; collectorHeld: number; pendingCount: number;
  cashiers: (DeskTopupTotals & { id: string; fullName: string; isActive: boolean; cashWithdrawals: number; collected: number; cashOnHand: number })[];
  collectors: { id: string; fullName: string; held: number }[];
  collections: CashCollectionRow[];
}

export interface ViewerGrant { _id: string; buyerId: string; buyer: { name?: string; username?: string } | null; status: 'invited' | 'accepted' | 'rejected' | 'revoked'; expiresAt?: string; allEvents: boolean; eventIds: string[]; sections: string[] }
