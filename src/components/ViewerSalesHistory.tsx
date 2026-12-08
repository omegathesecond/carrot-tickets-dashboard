import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useViewerDashboard } from '@/contexts/ViewerDashboardContext';
import { viewerRequest } from '@/lib/viewerDashboard';
import { SalesTable } from '@/components/SalesTable';
import { TablePagination } from '@/components/TablePagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TicketSale } from '@/types';

type ScopedSale = Pick<TicketSale, '_id' | 'eventId' | 'createdAt' | 'customerName' | 'customerPhone' | 'quantity' | 'totalAmount' | 'currency' | 'settlementCurrency' | 'amountCharged' | 'paymentMethod' | 'paymentStatus' | 'channel'>;
export function ViewerSalesHistory() {
  const { dashboard, token, loading, error: accessError } = useViewerDashboard();
  const [eventId, setEventId] = useState(() => new URLSearchParams(window.location.search).get('eventId') || '');
  const [page, setPage] = useState(1);
  const allowed = !!dashboard?.sections.includes('ticket_sales') && (!eventId || dashboard.events.some(event => event._id === eventId));
  const query = useQuery({
    queryKey: ['viewer-sales', dashboard?.grantId, eventId, page],
    queryFn: () => viewerRequest<{ rows: ScopedSale[]; total: number; limit: number }>(`/sections/ticket_sales?${new URLSearchParams({ page: String(page), ...(eventId ? { eventId } : {}) })}`, token!),
    enabled: !!token && allowed && !accessError, refetchInterval: 15000, retry: false,
  });
  if (loading) return <p className="p-8">Loading dashboard access…</p>;
  if (accessError || !allowed) return <p role="alert" className="p-8">{accessError || 'Access to these sales was removed or has expired.'}</p>;
  if (query.isError) return <p role="alert" className="p-8">{query.error.message}</p>;
  if (query.isPending) return <p className="p-8">Loading sales…</p>;
  const events = new Map(dashboard!.events.map(event => [event._id, event.name]));
  const sales = query.data.rows.map(sale => ({ ...sale, event: { name: events.get(sale.eventId) || sale.eventId, currency: sale.currency } }));
  return <div className="p-8 space-y-6"><div><p className="text-sm text-orange-700">{dashboard?.owner.name} · Viewer · Read only</p><h1 className="text-3xl font-bold">Sales History</h1><p className="text-slate-600">View ticket sales</p></div>
    <label>Event <select aria-label="Select event" value={eventId} onChange={event => { setEventId(event.target.value); setPage(1); }}><option value="">All shared events</option>{dashboard?.events.map(event => <option key={event._id} value={event._id}>{event.name}</option>)}</select></label>
    <Card><CardHeader><CardTitle>Sales</CardTitle></CardHeader><CardContent><SalesTable sales={sales} /><TablePagination page={page} totalPages={Math.ceil(query.data.total / query.data.limit)} total={query.data.total} itemLabel="sale" onPageChange={setPage} busy={query.isFetching} /></CardContent></Card>
  </div>;
}
