import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest } from '@/lib/viewerDashboard';
import { EventInformationContent } from '@/components/EventInformationContent';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Event } from '@/types';

type ScopedEvent = Pick<Event, '_id' | 'name' | 'venue' | 'eventLocation' | 'category' | 'eventDate' | 'startTime' | 'endTime' | 'isMultiDay' | 'description' | 'status' | 'capacity'>;

/** Uses the organizer's Event Information card, backed only by the live viewer grant. */
export function ViewerEventDetails() {
  const { id } = useParams<{ id: string }>();
  const { token, dashboard, loading, error: accessError } = useViewerDashboard();
  const allowed = !!id && !!dashboard?.sections.includes('events') && dashboard.events.some(event => event._id === id);
  const query = useQuery({
    queryKey: ['viewer-event', dashboard?.grantId, id],
    queryFn: () => viewerRequest<{ rows: ScopedEvent[] }>(`/sections/events?eventId=${encodeURIComponent(id!)}`, token!),
    enabled: !!token && allowed && !accessError,
    refetchInterval: 15000,
    retry: false,
  });
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (accessError || !allowed) return <p role="alert" className="p-8">{accessError || 'Access to this event was removed or has expired.'}</p>;
  if (query.isError) return <p role="alert" className="p-8">{query.error.message}</p>;
  if (query.isPending) return <p className="p-8">Loading event details…</p>;
  const event = query.data.rows[0];
  if (!event) return <p role="alert" className="p-8">Event not found or access removed.</p>;
  return <div className="p-8 space-y-6">
    <Card><CardContent className="p-4 sm:p-6"><Link className="text-orange-700 underline text-sm" to="/events">Back to Events</Link><p className="mt-3 text-sm text-orange-700">{dashboard?.owner.name} · Viewer · Read only</p><h1 className="text-xl sm:text-3xl font-bold">{event.name}</h1><p className="capitalize">{event.status}</p></CardContent></Card>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6"><div className="lg:col-span-2"><Card><CardHeader><CardTitle>Event Information</CardTitle></CardHeader><EventInformationContent event={event} totalCapacity={event.capacity} /></Card></div></div>
  </div>;
}
