import { growthWalletEnabled } from '@/lib/growthWalletPreview';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { VIEWER_SECTIONS, viewerStartPath } from '@/lib/viewerDashboard';
import { Fragment, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Globe2,
  LayoutDashboard,
  Wallet,
  Calendar,
  ShoppingCart,
  History,
  ScanLine,
  BarChart3,
  Settings2,
  Users,
  UsersRound,
  Banknote,
  ShieldCheck,
  Building2,
  Ticket,
  Flag,
  Video,
  Sparkles,
  ExternalLink,
  X,
  Bus,
  Route,
  Truck,
  Armchair,
  Receipt,
  Smartphone,
  Store,
  type LucideIcon,
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { useMyVenue } from '@/hooks/useMyVenue';
import { BRAND_NAME } from '@/lib/brand';
import { getOperatorContext, operatorLabel, operatorHomePath } from '@/lib/operatorContext';
import { SOCIAL_LOGIN_URL, mintSocialFeedUrl } from '@/lib/socialFeed';
import {
  TicketsPermission,
  hasPermission,
  canManageEvents,
  canManageAccess,
  canViewUsers,
  canPrintWristbands,
  canModerateSocial,
  canManageTransport,
  canViewTagWithdrawals,
} from '@/lib/permissions';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  show: boolean;
}

const navigationClass = (isActive: boolean) =>
  `flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 border border-orange-200'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
  }`;

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();
  const viewer = useViewerDashboard();
  const [openingSocial, setOpeningSocial] = useState(false);
  const ctx = getOperatorContext(user);
  const homePath = viewer.active && viewer.dashboard ? viewerStartPath(viewer.dashboard) : operatorHomePath(ctx);
  // Shown for an eligible account — and also when the lookup FAILED, so the
  // Venue page stays reachable to show that failure instead of the section
  // silently vanishing.
  const myVenue = useMyVenue();

  // Open the brand social feed in a new tab, already signed in via a one-time
  // SSO handoff. Falls back to the social login page if the handoff can't be
  // minted. (LoginPage reuses mintSocialFeedUrl for the post-login landing.)
  async function openSocialFeed() {
    onClose();
    setOpeningSocial(true);
    try {
      const url = await mintSocialFeedUrl();
      window.open(url ?? SOCIAL_LOGIN_URL, '_blank', 'noopener');
    } finally {
      setOpeningSocial(false);
    }
  }

  // Sales-only accounts (e.g. a reseller like PicknPay) lack event-management
  // and scanning permissions, so the Events and Entry Scan tabs are hidden —
  // their job is only to sell tickets. Full vendor accounts keep every tab.
  const navigation: NavigationItem[] = viewer.active ? VIEWER_SECTIONS.filter(section => viewer.dashboard?.sections.includes(section.id)).map(section => ({ name: section.label, href: section.path, icon: section.id === 'events' ? Calendar : LayoutDashboard, show: true })) : [
    { name: 'Guarantees', href: '/provider/guarantees', icon: ShieldCheck, show: user?.userType === 'vendor' && user?.operatorType === 'services' },
    {
      name: 'Dashboard',
      href: homePath,
      icon: LayoutDashboard,
      show: true,
    },
    { name: 'Partner site', href: '/partners', icon: Globe2, show: user?.userType === 'vendor' && hasPermission(user, TicketsPermission.EDIT_EVENT) },
    {
      name: 'Growth Wallet',
      href: '/growth-wallet',
      icon: Wallet,
      show: growthWalletEnabled && user?.userType === 'vendor' && canManageEvents(user),
    },
    {
      name: 'Events',
      href: '/events',
      icon: Calendar,
      show: canManageEvents(user),
    },
    { name: 'Marketplace', href: '/marketplace', icon: ShoppingCart, show: user?.userType === 'vendor' },
    {
      name: 'Updates',
      href: '/updates',
      icon: Video,
      show: canManageEvents(user),
    },
    {
      name: 'Venue',
      href: '/venue',
      icon: Store,
      show: !!myVenue.data?.eligible || myVenue.isError,
    },
    {
      name: 'Complimentary / Sell Tickets',
      href: '/sell-tickets',
      icon: ShoppingCart,
      show: hasPermission(user, TicketsPermission.SELL_TICKETS),
    },
    {
      name: 'Sales History',
      href: '/sales-history',
      icon: History,
      show: hasPermission(user, TicketsPermission.VIEW_SALES),
    },
    {
      name: 'Entry Scan',
      href: '/entry-scan',
      icon: ScanLine,
      show: hasPermission(user, TicketsPermission.SCAN_TICKETS),
    },
    {
      name: 'Gate Operators',
      href: '/gate-operators',
      icon: ShieldCheck,
      show: canManageAccess(user),
    },
    {
      name: 'Cashiers',
      href: '/cashiers',
      icon: Banknote,
      // Organizer cashiers live inside their event (Cashless > Cashiers);
      // this entry is now only Carrot's own platform-scoped staff.
      show: !!user?.isSuperAdmin,
    },
    {
      name: 'Analytics',
      href: '/analytics',
      icon: BarChart3,
      show: hasPermission(user, TicketsPermission.VIEW_STATS),
    },
    {
      name: 'Tag withdrawals',
      href: '/tag-withdrawals',
      icon: Banknote,
      show: canViewTagWithdrawals(user),
    },
    {
      name: 'Users',
      href: '/users',
      icon: UsersRound,
      show: canViewUsers(user),
    },
    {
      name: 'Wristbands',
      href: '/wristbands',
      icon: Ticket,
      show: canPrintWristbands(user),
    },
    {
      name: 'Reports',
      href: '/reports',
      icon: Flag,
      show: canModerateSocial(user),
    },
    {
      name: 'Bus Trips',
      href: '/transport/trips',
      icon: Bus,
      show: canManageTransport(user),
    },
    {
      name: 'Bus Routes',
      href: '/transport/routes',
      icon: Route,
      show: canManageTransport(user),
    },
    {
      name: 'Vehicles',
      href: '/transport/vehicle-types',
      icon: Truck,
      show: canManageTransport(user),
    },
    {
      name: 'Bus Bookings',
      href: '/transport/bookings',
      icon: Armchair,
      show: canManageTransport(user),
    },
    // Permanent home for the handheld POS-app download — the one-time install
    // prompt only shows once, so every organizer keeps a link here. Visible to
    // all organizer accounts (owners and their gate/sales staff use the app).
    {
      name: 'Get the POS app',
      href: '/get-pos-app',
      icon: Smartphone,
      show: true,
    },
    { name: 'Manage dashboard access', href: '/dashboard-access', icon: Settings2, show: canManageAccess(user) },
    ...(user?.isSuperAdmin ? [
      { name: 'Organizers', href: '/organizers', icon: Building2, show: true },
      { name: 'Settings', href: '/settings', icon: Settings2, show: true },
      { name: 'Resellers', href: '/resellers', icon: Users, show: true },
      { name: 'Payouts', href: '/payouts', icon: Banknote, show: true },
      { name: 'Fees', href: '/fees', icon: Receipt, show: true },
    ] : []),
  ].filter((item) => item.show);

  return (
    <>
      {/* Mobile backdrop — tap to dismiss. Hidden from md up. */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 md:hidden transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Static column on desktop; off-canvas drawer on mobile. */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col
          transform transition-transform duration-200 md:static md:z-auto md:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Logo + mobile close */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <NavLink to={homePath} onClick={onClose} className="flex items-center space-x-3 group min-w-0">
            <img src="/carrot_tickets_icon.png" alt={BRAND_NAME} className="h-12 w-12 shrink-0" />
            <div className="space-y-0 min-w-0">
              <h2 className="text-lg font-bold text-slate-900">{BRAND_NAME}</h2>
              <p className="text-xs text-slate-500 truncate">
                {viewer.active ? viewer.dashboard?.owner.name || 'Shared dashboard' : user?.businessName || operatorLabel(ctx)}
              </p>
            </div>
          </NavLink>
          <button
            onClick={onClose}
            className="md:hidden p-1 -mr-1 text-slate-500 hover:text-slate-900"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation — tapping a link closes the drawer on mobile. */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navigation.map((item) => (
            <Fragment key={item.name}>
              <NavLink
                to={viewer.active && window.location.search ? `${item.href}${window.location.search}` : item.href}
                end={item.href === '/'}
                onClick={onClose}
                className={({ isActive }) => navigationClass(isActive)}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.name}</span>
              </NavLink>
              {!viewer.active && item.name === 'Dashboard' && canManageEvents(user) && (
                <button
                  type="button"
                  onClick={openSocialFeed}
                  disabled={openingSocial}
                  className={`${navigationClass(openingSocial)} w-full disabled:opacity-70`}
                >
                  <Sparkles className="h-5 w-5" />
                  <span>{openingSocial ? 'Opening…' : 'Brand Social Feed'}</span>
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
            </Fragment>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200">
          <div className="text-xs text-slate-500 space-y-1">
            <p>© 2026 {BRAND_NAME}</p>
            <p>Version 1.0.0</p>
            {!viewer.active && user && (
              <p className="text-orange-600 font-medium mt-2">
                {user.role === 'admin' ? '👑 Admin' : '🎫 Vendor'}
              </p>
            )}
            <p className="text-orange-600 font-medium mt-2">{viewer.active ? 'Viewer · Read only' : operatorLabel(ctx)}</p>
          </div>
        </div>
      </div>
    </>
  );
}
