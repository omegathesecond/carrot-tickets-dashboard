import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest } from '@/lib/viewerDashboard';
import { ApplicationHeading } from '@/components/marketplace/ApplicationHeading';
import { TablePagination } from '@/components/TablePagination';

type ScopedApplication = { _id: string; createdAt: string; status: string; paymentStatus: string; stallType: string; profile: { businessName: string; contactName: string; email: string; phone: string } };
export function ViewerApplications() {
  const { dashboard, token, loading, error: accessError } = useViewerDashboard();
  const [eventId, setEventId] = useState(() => new URLSearchParams(window.location.search).get('eventId') || '');
  const [page, setPage] = useState(1);
  const allowed = !!dashboard?.sections.includes('applications') && (!eventId || dashboard.events.some(event => event._id === eventId));
  const query = useQuery({
    queryKey: ['viewer-applications', dashboard?.grantId, eventId, page],
    queryFn: () => viewerRequest<{ rows: ScopedApplication[]; total: number; limit: number }>(`/sections/applications?${new URLSearchParams({ page: String(page), ...(eventId ? { eventId } : {}) })}`, token!),
    enabled: !!token && allowed && !accessError, refetchInterval: 15000, retry: false,
  });
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (accessError || !allowed) return <p role="alert" className="p-8">{accessError || 'Access to applications was removed or has expired.'}</p>;
  if (query.isError) return <p role="alert" className="p-8">{query.error.message}</p>;
  if (query.isPending) return <p className="p-8">Loading applications…</p>;
  return <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6"><div><p className="text-sm text-orange-700">{dashboard?.owner.name} · Viewer · Read only</p><h1 className="text-3xl font-bold tracking-tight">Marketplace</h1></div>
    <label>Event <select aria-label="Select event" value={eventId} onChange={event => { setEventId(event.target.value); setPage(1); }}><option value="">All shared events</option>{dashboard?.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label>
    <section className="space-y-3"><h2 className="text-2xl font-bold">Applications</h2>{query.data.rows.length === 0 && <p>No applications in this shared scope.</p>}{query.data.rows.map(application => <article key={application._id} className="space-y-4 rounded-xl border bg-card p-5"><ApplicationHeading application={application} /><div className="text-sm"><p>{application.profile.contactName}</p><p>{application.profile.email} · {application.profile.phone}</p><p>Stall: {application.stallType}</p></div></article>)}</section>
    <TablePagination page={page} totalPages={Math.ceil(query.data.total / query.data.limit)} total={query.data.total} itemLabel="application" onPageChange={setPage} busy={query.isFetching} />
  </div>;
}
