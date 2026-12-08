import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { LANDING_URL } from '@/lib/constants';
import { VIEWER_SESSION_KEY, viewerRequest, type ViewerDashboard } from '@/lib/viewerDashboard';
import { ViewerContext } from './ViewerDashboardContext';

export function ViewerDashboardProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(VIEWER_SESSION_KEY));
  const [dashboard, setDashboard] = useState<ViewerDashboard | null>(null);
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState('');
  const exit = useCallback(() => { sessionStorage.removeItem(VIEWER_SESSION_KEY); setToken(null); setDashboard(null); window.location.assign(LANDING_URL); }, []);
  const start = useCallback((value: string, data: ViewerDashboard) => {
    sessionStorage.setItem(VIEWER_SESSION_KEY, value); setToken(value); setDashboard(data); setError('');
  }, []);
  useEffect(() => {
    if (!token) return;
    let alive = true;
    async function refresh() {
      try { const current = await viewerRequest<ViewerDashboard>('', token!); if (current.expiresAt && new Date(current.expiresAt).getTime() <= Date.now()) throw new Error('Dashboard access has expired.'); if (alive) { setDashboard(current); setError(''); } }
      catch (e) { if (alive) { setDashboard(null); setError(e instanceof Error ? e.message : 'Could not verify dashboard access'); } }
      finally { if (alive) setLoading(false); }
    }
    void refresh();
    const interval = window.setInterval(() => void refresh(), 15000);
    const focus = () => void refresh();
    window.addEventListener('focus', focus);
    return () => { alive = false; window.clearInterval(interval); window.removeEventListener('focus', focus); };
  }, [token]);
  useEffect(() => {
    if (!dashboard?.expiresAt) return;
    const expiresAt = new Date(dashboard.expiresAt).getTime();
    let timer: number;
    const schedule = () => {
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) { setDashboard(null); setError('Dashboard access has expired.'); return; }
      timer = window.setTimeout(schedule, Math.min(remaining, 2147483647));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [dashboard]);
  return <ViewerContext.Provider value={{ active: !!token, token, dashboard, loading, error, start, exit }}>{children}</ViewerContext.Provider>;
}
