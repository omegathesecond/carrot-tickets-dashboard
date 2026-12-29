import { lazy, Suspense } from 'react';
import { growthWalletPreviewEnabled, growthWalletEnabled } from '@/lib/growthWalletPreview';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { ViewerDashboardProvider } from '@/contexts/ViewerDashboardProvider';
import { ViewerFinancials } from '@/components/ViewerFinancials';
import { ViewerEntryPage } from '@/pages/ViewerEntryPage';
import { ViewerAccessPage } from '@/pages/ViewerAccessPage';
import { useAuth } from '@/contexts/AuthContext';
import { Guarantees } from '@/components/Guarantees';
import { TagWithdrawalsPage } from '@/pages/TagWithdrawalsPage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/layout/Layout';

import { AdminRoute } from '@/components/AdminRoute';
import { ResellerAuthProvider } from '@/contexts/ResellerAuthContext';
import { ResellerProtectedRoute } from '@/components/ResellerProtectedRoute';
import { ResellerLayout } from '@/components/layout/ResellerLayout';
import { ResellerLoginPage } from '@/pages/reseller/ResellerLoginPage';
import { ResellerPosPage } from '@/pages/reseller/ResellerPosPage';
import { ResellerOperatorsPage } from '@/pages/reseller/ResellerOperatorsPage';
import { ResellerHubsPage } from '@/pages/reseller/ResellerHubsPage';
import { ResellerHubDetailPage } from '@/pages/reseller/ResellerHubDetailPage';
import { ResellerSalesHistoryPage } from '@/pages/reseller/ResellerSalesHistoryPage';
import { ResellerReportsPage } from '@/pages/reseller/ResellerReportsPage';
import { ResellerPayoutsPage } from '@/pages/reseller/ResellerPayoutsPage';
import { AllocationPage } from '@/pages/reseller/AllocationPage';
import { AllocationLoginPage } from '@/pages/reseller/AllocationLoginPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { GetPosAppPage } from '@/pages/GetPosAppPage';
import { VenuePage } from '@/pages/VenuePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EventsPage } from '@/pages/EventsPage';
import { EventDetailsPage } from '@/pages/EventDetailsPage';
import { UpdatesPage } from '@/pages/UpdatesPage';
import { TicketSalesPage } from '@/pages/TicketSalesPage';
import { SalesHistoryPage } from '@/pages/SalesHistoryPage';
import { EntryScanPage } from '@/pages/EntryScanPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { UsersPage } from '@/pages/UsersPage';
import { ViewUsersRoute } from '@/components/ViewUsersRoute';
import { ReportsPage } from '@/pages/ReportsPage';
import { ModerateSocialRoute } from '@/components/ModerateSocialRoute';
import { WristbandsPage } from '@/pages/WristbandsPage';
import { WristbandsRoute } from '@/components/WristbandsRoute';
import { SettingsPage } from '@/pages/SettingsPage';
import { OrganizersPage } from '@/pages/OrganizersPage';
import { ResellersPage } from '@/pages/ResellersPage';
import { ResellerDetailPage } from '@/pages/ResellerDetailPage';
import { HubDetailPage } from '@/pages/HubDetailPage';
import { OrganizerPayoutsPage } from '@/pages/OrganizerPayoutsPage';
import { FeesPage } from '@/pages/FeesPage';
import { GateOperatorsPage } from '@/pages/GateOperatorsPage';
import { GateOperatorDetailPage } from '@/pages/GateOperatorDetailPage';
import { CashiersPage } from '@/pages/CashiersPage';
import { CashierDetailPage } from '@/pages/CashierDetailPage';
import { StallDetailPage } from '@/pages/StallDetailPage';
import { TransportRoute } from '@/components/TransportRoute';
import { VehicleTypesPage } from '@/pages/VehicleTypesPage';
import { TransportRoutesPage } from '@/pages/TransportRoutesPage';
import { TripsPage } from '@/pages/TripsPage';
import { BookingsPage } from '@/pages/BookingsPage';

const PartnerEditor = lazy(() => import('@/features/partners/PartnerEditor'));
const GrowthWallet = lazy(() =>
  import('@/features/growth-wallet/GrowthWallet').then(module => ({ default: module.GrowthWallet }))
);
const LiveGrowthWallet = lazy(() => import('@/features/growth-wallet/LiveGrowthWallet').then(module => ({ default: module.LiveGrowthWalletRoute })));
const walletLoading = <p className="p-6" role="status">Loading Growth Wallet preview…</p>;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function DashboardHome() {
  const { user } = useAuth();
  const viewer = useViewerDashboard();
  return !viewer.active && user?.operatorType === 'services' ? <div className="p-6 max-w-6xl"><Guarantees /></div> : <DashboardPage />;
}

function App() {
  // Public, explicitly labelled sample preview; does not initialise a real
  // account session or make API requests. Excluded from prod API builds.
  if (growthWalletPreviewEnabled && window.location.pathname.replace(/\/$/, '') === '/growth-wallet-preview') {
    return (
      <ErrorBoundary>
        <Router><Suspense fallback={walletLoading}><GrowthWallet standalone /></Suspense></Router>
      </ErrorBoundary>
    );
  }
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ViewerDashboardProvider><AuthProvider>
          <Router>
            <div className="w-full h-screen">
              <Routes>
                <Route path="/viewer-entry" element={<ViewerEntryPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardHome />} />
                  {growthWalletEnabled && (
                    <Route path="growth-wallet" element={<Suspense fallback={walletLoading}><LiveGrowthWallet /></Suspense>} />
                  )}
                  <Route path="partners" element={<Suspense fallback={<p className="p-6">Loading partner site…</p>}><PartnerEditor /></Suspense>} />
                  <Route path="events" element={<EventsPage />} />
                  <Route path="provider/guarantees" element={<div className="p-6 max-w-6xl"><Guarantees /></div>} />
                  <Route path="marketplace" element={<MarketplacePage />} />
                  <Route path="events/:id" element={<EventDetailsPage />} />
                  <Route path="updates" element={<UpdatesPage />} />
                  <Route path="sell-tickets" element={<TicketSalesPage />} />
                  <Route path="sales-history" element={<SalesHistoryPage />} />
                  <Route path="entry-scan" element={<EntryScanPage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="users" element={<ViewUsersRoute><UsersPage /></ViewUsersRoute>} />
                  <Route path="reports" element={<ModerateSocialRoute><ReportsPage /></ModerateSocialRoute>} />
                  <Route path="wristbands" element={<WristbandsRoute><WristbandsPage /></WristbandsRoute>} />
                  <Route path="financial" element={<ViewerFinancials />} />
                  <Route path="dashboard-access" element={<ViewerAccessPage />} />
                  <Route path="settings" element={<AdminRoute><SettingsPage /></AdminRoute>} />
                  <Route path="organizers" element={<AdminRoute><OrganizersPage /></AdminRoute>} />
                  <Route path="resellers" element={<AdminRoute><ResellersPage /></AdminRoute>} />
                  <Route path="resellers/:id" element={<AdminRoute><ResellerDetailPage /></AdminRoute>} />
                  <Route path="resellers/:id/hubs/:hubId" element={<AdminRoute><HubDetailPage /></AdminRoute>} />
                  <Route path="tag-withdrawals" element={<TagWithdrawalsPage key="tags" />} />
                  <Route path="ticket-refunds" element={<TagWithdrawalsPage key="refunds" refunds />} />
                  <Route path="payouts" element={<AdminRoute><OrganizerPayoutsPage /></AdminRoute>} />
                  <Route path="fees" element={<AdminRoute><FeesPage /></AdminRoute>} />
                  <Route path="gate-operators" element={<GateOperatorsPage />} />
                  <Route path="gate-operators/:id" element={<GateOperatorDetailPage />} />
                  <Route path="get-pos-app" element={<GetPosAppPage />} />
                  <Route path="venue" element={<VenuePage />} />
                  <Route path="venue/stalls/:merchantId" element={<StallDetailPage />} />
                  <Route path="cashiers" element={<CashiersPage />} />
                  <Route path="cashiers/:id" element={<CashierDetailPage />} />
                  <Route path="events/:id/stalls/:merchantId" element={<StallDetailPage />} />
                  <Route path="transport/vehicle-types" element={<TransportRoute><VehicleTypesPage /></TransportRoute>} />
                  <Route path="transport/routes" element={<TransportRoute><TransportRoutesPage /></TransportRoute>} />
                  <Route path="transport/trips" element={<TransportRoute><TripsPage /></TransportRoute>} />
                  <Route path="transport/bookings" element={<TransportRoute><BookingsPage /></TransportRoute>} />
                </Route>
                <Route path="/reseller/login" element={<ResellerLoginPage />} />
                {/* Standalone minimal allocation view (no sidebar) for reseller
                    partners like DeltaPay who only track their pre-bought block.
                    Email + password login (not the till-operator loginCode/PIN).
                    One shared ResellerAuthProvider wraps both the login and the
                    view, so a successful login sets auth state in the SAME
                    provider the /allocation route reads — no cross-provider race. */}
                <Route element={<ResellerAuthProvider><Outlet /></ResellerAuthProvider>}>
                  <Route path="/allocation/login" element={<AllocationLoginPage />} />
                  <Route
                    path="/allocation"
                    element={
                      <ResellerProtectedRoute loginPath="/allocation/login">
                        <AllocationPage />
                      </ResellerProtectedRoute>
                    }
                  />
                </Route>
                <Route
                  path="/reseller"
                  element={
                    <ResellerAuthProvider>
                      <ResellerProtectedRoute>
                        <ResellerLayout />
                      </ResellerProtectedRoute>
                    </ResellerAuthProvider>
                  }
                >
                  <Route index element={<ResellerPosPage />} />
                  <Route path="sales-history" element={
                    <ResellerProtectedRoute requires="reseller:view_hub_sales"><ResellerSalesHistoryPage /></ResellerProtectedRoute>
                  } />
                  <Route path="reports" element={
                    <ResellerProtectedRoute requires="reseller:view_reports"><ResellerReportsPage /></ResellerProtectedRoute>
                  } />
                  <Route path="operators" element={
                    <ResellerProtectedRoute requires="reseller:manage_operators"><ResellerOperatorsPage /></ResellerProtectedRoute>
                  } />
                  <Route path="hubs" element={
                    <ResellerProtectedRoute requires="reseller:view_hub_sales"><ResellerHubsPage /></ResellerProtectedRoute>
                  } />
                  <Route path="hubs/:hubId" element={
                    <ResellerProtectedRoute requires="reseller:view_hub_sales"><ResellerHubDetailPage /></ResellerProtectedRoute>
                  } />
                  <Route path="tag-withdrawals" element={<TagWithdrawalsPage key="tags" />} />
                  <Route path="payouts" element={
                    <ResellerProtectedRoute requires="reseller:request_payout"><ResellerPayoutsPage /></ResellerProtectedRoute>
                  } />
                </Route>
              </Routes>
              <Toaster position="top-right" richColors />
            </div>
          </Router>
        </AuthProvider></ViewerDashboardProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
