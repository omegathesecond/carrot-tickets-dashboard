import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { VIEWER_SECTIONS, viewerRequest } from '@/lib/viewerDashboard';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';

type Row = Record<string, unknown>;
type Section = { rows: Row[]; total: number; page: number; limit: number };
const columns: Record<string, [string, string][]> = {
  applications: [['profile.businessName', 'Business'], ['profile.contactName', 'Contact'], ['stallType', 'Stall'], ['status', 'Status'], ['paymentStatus', 'Payment'], ['createdAt', 'Received']],
  attendance: [['ticketId', 'Ticket'], ['customerName', 'Guest'], ['ticketType', 'Type'], ['status', 'Status'], ['checkedInAt', 'Checked in']],
  ticket_sales: [['saleId', 'Sale'], ['customerName', 'Customer'], ['quantity', 'Tickets'], ['totalAmount', 'Amount'], ['currency', 'Currency'], ['paymentStatus', 'Payment'], ['soldAt', 'Sold']],
  financial: [['saleId', 'Sale'], ['totalAmount', 'Gross amount'], ['currency', 'Currency'], ['paymentStatus', 'Payment'], ['refundedAmount', 'Refunded'], ['organizerProceeds', 'Organizer proceeds'], ['soldAt', 'Sold']],
  reports: [['_id.eventId', 'Event'], ['_id.currency', 'Currency'], ['_id.paymentStatus', 'Payment status'], ['orders', 'Orders'], ['quantity', 'Tickets'], ['grossAmount', 'Recorded gross amount']],
};
function cell(row: Row, key: string, eventNames: Map<string, string>) {
  const value = key.split('.').reduce<unknown>((current, part) => current && typeof current === 'object' ? (current as Row)[part] : undefined, row);
  if (value === null || value === undefined) return '—';
  if (key === '_id.eventId') return eventNames.get(String(value)) || String(value);
  if (key.endsWith('At')) return new Date(String(value)).toLocaleString();
  return typeof value === 'object' ? '—' : String(value);
}

/** The normal organizer dashboard chrome hosts only grant-scoped read models.
 * Owner page components (and their write effects) are never mounted in viewer mode. */
export function ViewerDashboardPage() {
  const { dashboard, token, error: accessError, loading, exit } = useViewerDashboard();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const routeEvent = location.pathname.match(/^\/events\/([^/]+)$/)?.[1];
  const selectedEvent = routeEvent || params.get('eventId') || '';
  const route = VIEWER_SECTIONS.find(item => item.path === location.pathname || (routeEvent && item.id === 'events'));
  const section = route?.id;
  const allowed = !!dashboard && !!section && dashboard.sections.includes(section);
  const eventAllowed = !selectedEvent || !!dashboard?.events.some(event => event._id === selectedEvent);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Section | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { setPage(1); }, [section, selectedEvent]);
  useEffect(() => {
    if (!allowed || !eventAllowed || !token || accessError) { setData(null); return; }
    let alive = true;
    setData(null); setError('');
    const query = new URLSearchParams({ page: String(page), ...(selectedEvent ? { eventId: selectedEvent } : {}) });
    async function load() {
      try { const result = await viewerRequest<Section>(`/sections/${section}?${query}`, token!); if (alive) { setData(result); setError(''); } }
      catch (e) { if (alive) { setData(null); setError(e instanceof Error ? e.message : 'Could not load this section'); } }
    }
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => { alive = false; window.clearInterval(interval); };
  }, [allowed, eventAllowed, token, accessError, section, selectedEvent, page, refresh]);
  if (loading) return <p className="p-6">Loading dashboard access…</p>;
  if (accessError || !dashboard) return <div className="p-6 space-y-4"><p role="alert">{accessError || 'Dashboard access is unavailable.'}</p><Button onClick={exit}>Back to Carrot</Button></div>;
  if (!allowed || !eventAllowed) return <div className="p-6"><h1 className="text-xl font-semibold">Access not granted</h1><p>This organizer has not shared this event or section with you.</p></div>;
  const eventNames = new Map(dashboard.events.map(event => [event._id, event.name]));
  return <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
    <div className="flex flex-wrap justify-between items-start gap-4"><div><p className="text-sm text-orange-700">{dashboard.owner.name} · Viewer · Read only</p><h1 className="text-2xl font-bold">{route.label}</h1></div><label className="text-sm space-x-2">Event<select aria-label="Select event" className="rounded-lg border bg-white p-2" value={selectedEvent} onChange={e => { const next = new URLSearchParams(params); if (e.target.value) next.set('eventId', e.target.value); else next.delete('eventId'); if (routeEvent) window.location.assign(`/events?${next}`); else setParams(next); }}><option value="">All shared events</option>{dashboard.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label></div>
    {section === 'financial' && <p className="text-sm text-slate-600">Recorded sales and proceeds. These amounts are not withdrawable balances.</p>}
    {error && <div role="alert" className="rounded-lg border border-red-300 bg-white p-4"><p>{error}</p><Button variant="outline" onClick={() => setRefresh(value => value + 1)}>Retry</Button></div>}
    {!data && !error && <p>Loading {route.label.toLowerCase()}…</p>}
    {data && <>
      <p className="text-sm text-slate-500">{data.total} {section === 'events' || section === 'dashboard' ? 'shared events' : 'records'}</p>
      {section === 'events' || section === 'dashboard' ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.rows.map(row => <article key={String(row._id)} className="rounded-xl border bg-white shadow-sm p-5 space-y-3"><h2 className="font-semibold">{String(row.name)}</h2><dl className="text-sm space-y-2">{[['eventDate', 'Date'], ['venue', 'Venue'], ['status', 'Status'], ['capacity', 'Capacity'], ['totalTicketsSold', 'Tickets sold']].map(([key, label]) => <div className="flex justify-between gap-4" key={key}><dt className="text-slate-500">{label}</dt><dd>{cell(row, key, eventNames)}</dd></div>)}</dl>{dashboard.sections.includes('events') && !routeEvent && <Link className="text-orange-700 underline text-sm" to={`/events/${row._id}?eventId=${row._id}`}>View event</Link>}</article>)}</div> : <div className="rounded-xl border bg-white"><Table><TableHeader><TableRow>{columns[section]?.map(([key, label]) => <TableHead key={key}>{label}</TableHead>)}</TableRow></TableHeader><TableBody>{data.rows.map((row, index) => <TableRow key={typeof row._id === 'string' ? row._id : index}>{columns[section]?.map(([key]) => <TableCell key={key}>{cell(row, key, eventNames)}</TableCell>)}</TableRow>)}</TableBody></Table></div>}
      {data.total === 0 && <p>No records in this shared scope.</p>}
      <div className="flex items-center gap-4"><Button variant="outline" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</Button><span className="text-sm">Page {page}</span><Button variant="outline" disabled={page * data.limit >= data.total} onClick={() => setPage(value => value + 1)}>Next</Button></div>
    </>}
  </div>;
}
