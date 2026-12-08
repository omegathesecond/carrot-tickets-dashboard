import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest, viewerStartPath, type ViewerDashboard } from '@/lib/viewerDashboard';
import { Button } from '@/components/ui/button';

export function ViewerEntryPage() {
  const { start, exit } = useViewerDashboard();
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const values = new URLSearchParams(window.location.hash.slice(1));
    const handoff = values.get('handoff');
    const eventId = values.get('eventId');
    window.history.replaceState(null, '', window.location.pathname);
    if (!handoff) { setError('Open this dashboard from the invitation in Carrot.'); return; }
    viewerRequest<{ token: string; dashboard: ViewerDashboard }>('/exchange', undefined, { method: 'POST', body: JSON.stringify({ handoff }) })
      .then(({ token, dashboard }) => {
        if (eventId && !dashboard.events.some(event => event._id === eventId)) throw new Error('Access to this event was removed.');
        start(token, dashboard);
        const target = eventId && dashboard.sections.includes('events') ? `/events/${eventId}` : viewerStartPath(dashboard);
        navigate(`${target}${eventId ? `?eventId=${encodeURIComponent(eventId)}` : ''}`, { replace: true });
      }).catch(e => setError(e instanceof Error ? e.message : 'Could not open dashboard'));
  }, [start, navigate]);
  return <main className="min-h-screen grid place-content-center gap-4 p-6"><h1 className="text-xl font-semibold">Open organizer dashboard</h1>{error ? <><p role="alert">{error}</p><Button onClick={exit}>Back to Carrot</Button></> : <p>Opening your read-only dashboard…</p>}</main>;
}
