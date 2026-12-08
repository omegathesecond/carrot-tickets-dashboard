import { useState } from 'react';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { EventFinancialsTab } from '@/components/EventFinancialsTab';
export function ViewerFinancials() {
  const { active, dashboard, loading, error } = useViewerDashboard();
  const [eventId, setEventId] = useState(() => new URLSearchParams(window.location.search).get('eventId') || '');
  if (!active) return <p className="p-8">Access not granted.</p>;
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (error || !dashboard?.sections.includes('financial')) return <p role="alert" className="p-8">{error || 'Access to financial information was removed or has expired.'}</p>;
  return <div className="p-8 space-y-6"><div><p className="text-sm text-orange-700">{dashboard.owner.name} · Viewer · Read only</p><h1 className="text-3xl font-bold">Financials</h1></div>
    <label>Event <select aria-label="Select event" value={eventId} onChange={event => setEventId(event.target.value)}><option value="">Select an event</option>{dashboard.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label>
    {eventId && (dashboard.events.some(event => event._id === eventId) ? <EventFinancialsTab eventId={eventId} /> : <p role="alert">Access to this event was removed.</p>)}
  </div>;
}
