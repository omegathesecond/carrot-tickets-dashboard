import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest } from '@/lib/viewerDashboard';
import { EventCardContent } from '@/components/EventCardContent';
import { Card } from '@/components/ui/card';
import type { Event } from '@/types';

type ScopedEvent = Pick<Event, '_id' | 'name' | 'posterUrl' | 'thumbnailUrl' | 'status' | 'category' | 'venue' | 'eventDate' | 'startTime' | 'endTime' | 'isMultiDay' | 'totalTicketsSold' | 'capacity' | 'ticketTypes' | 'cashlessRequestedAt' | 'cashless'>;
export function ViewerEvents() {
  const { dashboard, token, loading, error: accessError } = useViewerDashboard();
  const [params, setParams] = useSearchParams();
  const eventId = params.get('eventId') || '';
  const [page, setPage] = [Number(params.get('page') || 1), (value: number) => { const next = new URLSearchParams(params); next.set('page', String(value)); setParams(next); }];
  const allowed = !!dashboard?.sections.includes('events') && (!eventId || dashboard.events.some(event => event._id === eventId));
  const query = useQuery({
    queryKey: ['viewer-events', dashboard?.grantId, eventId, page],
    queryFn: () => viewerRequest<{ rows: ScopedEvent[]; total: number; limit: number }>(`/sections/events?${new URLSearchParams({ page: String(page), ...(eventId ? { eventId } : {}) })}`, token!),
    enabled: !!token && allowed && !accessError && Number.isSafeInteger(page) && page > 0,
    refetchInterval: 15000, retry: false,
  });
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (accessError || !allowed) return <p role="alert" className="p-8">{accessError || 'Access to these events was removed or has expired.'}</p>;
  if (!Number.isSafeInteger(page) || page < 1) return <p role="alert" className="p-8">Invalid page.</p>;
  if (query.isError) return <p role="alert" className="p-8">{query.error.message}</p>;
  if (query.isPending) return <p className="p-8">Loading events…</p>;
  return <div className="p-8 space-y-6"><div><p className="text-sm text-orange-700">{dashboard?.owner.name} · Viewer · Read only</p><h1 className="text-2xl font-bold">Events</h1></div>
    <label>Event <select aria-label="Select event" value={eventId} onChange={e => { const next = new URLSearchParams(); if (e.target.value) next.set('eventId', e.target.value); setParams(next); }}><option value="">All shared events</option>{dashboard?.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label>
    {query.data.rows.length === 0 ? <p>No events in this shared scope.</p> : <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{query.data.rows.map(event => <Card key={event._id} className="hover:shadow-lg transition-shadow"><EventCardContent event={event} eventFrom={`/events?${params}`} searchQuery="" isAdmin={false} /></Card>)}</div>}
    <div className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span><button disabled={page * query.data.limit >= query.data.total} onClick={() => setPage(page + 1)}>Next</button></div>
  </div>;
}
