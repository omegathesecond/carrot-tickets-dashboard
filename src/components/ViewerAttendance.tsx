import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest } from '@/lib/viewerDashboard';
import { ScanTable } from '@/components/ScanTable';
import { TablePagination } from '@/components/TablePagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type ScopedScan = { _id: string; eventId: string; ticketId: { ticketId: string } | null; isValid: boolean; scannedAt: string };
export function ViewerAttendance() {
  const { dashboard, token, loading, error: accessError } = useViewerDashboard();
  const [eventId, setEventId] = useState(() => new URLSearchParams(window.location.search).get('eventId') || '');
  const [page, setPage] = useState(1);
  const allowed = !!dashboard?.sections.includes('attendance') && (!eventId || dashboard.events.some(event => event._id === eventId));
  const query = useQuery({
    queryKey: ['viewer-attendance', dashboard?.grantId, eventId, page],
    queryFn: () => viewerRequest<{ rows: ScopedScan[]; total: number; limit: number }>(`/sections/attendance?${new URLSearchParams({ page: String(page), ...(eventId ? { eventId } : {}) })}`, token!),
    enabled: !!token && allowed && !accessError, refetchInterval: 15000, retry: false,
  });
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (accessError || !allowed) return <p role="alert" className="p-8">{accessError || 'Access to attendance was removed or has expired.'}</p>;
  if (query.isError) return <p role="alert" className="p-8">{query.error.message}</p>;
  if (query.isPending) return <p className="p-8">Loading attendance…</p>;
  const events = new Map(dashboard!.events.map(event => [event._id, event.name]));
  const scans = query.data.rows.map(scan => ({ ...scan, event: { name: events.get(scan.eventId) }, status: scan.isValid ? 'success' : 'failed' }));
  return <div className="p-8 space-y-6"><div><p className="text-sm text-orange-700">{dashboard?.owner.name} · Viewer · Read only</p><h1 className="text-3xl font-bold">Entry Scan</h1></div>
    <label>Event <select aria-label="Select event" value={eventId} onChange={event => { setEventId(event.target.value); setPage(1); }}><option value="">All shared events</option>{dashboard?.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label>
    <Card><CardHeader><CardTitle>Recent Scans</CardTitle></CardHeader><CardContent><ScanTable scans={scans} /><TablePagination page={page} totalPages={Math.ceil(query.data.total / query.data.limit)} total={query.data.total} itemLabel="scan" onPageChange={setPage} busy={query.isFetching} /></CardContent></Card>
  </div>;
}
