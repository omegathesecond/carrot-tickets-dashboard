export const VIEWER_SESSION_KEY = 'carrot_dashboard_viewer_session';
/** Viewer credentials use their own channel. An unrelated owner session must
 * not initialize or redirect while an invitation is being opened or viewed. */
export function isViewerSessionContext() {
  return window.location.pathname === '/viewer-entry' || !!sessionStorage.getItem(VIEWER_SESSION_KEY);
}
export type ViewerDashboard = {
  grantId: string;
  owner: { id: string; name: string; logoUrl?: string };
  sections: string[];
  events: { _id: string; name: string; posterUrl?: string }[];
  expiresAt?: string;
};
export const VIEWER_SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', path: '/' },
  { id: 'events', label: 'Events', path: '/events' },
  { id: 'applications', label: 'Applications', path: '/marketplace' },
  { id: 'attendance', label: 'Attendance', path: '/entry-scan' },
  { id: 'ticket_sales', label: 'Ticket sales', path: '/sales-history' },
  { id: 'reports', label: 'Reports', path: '/analytics' },
  { id: 'financial', label: 'Financial information', path: '/financial' },
];
export const viewerStartPath = (dashboard: ViewerDashboard) => VIEWER_SECTIONS.find(section => dashboard.sections.includes(section.id))?.path || '/';
export async function viewerRequest<T>(path: string, token?: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/public/viewer-session${path}`, {
    ...options, cache: 'no-store', headers: {
      'Content-Type': 'application/json', 'X-API-Key': import.meta.env.VITE_APP_API_KEY,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const body = await response.json();
  if (!response.ok || !body.success) throw new Error(body.message || `Dashboard request failed (${response.status})`);
  return body.data as T;
}
