import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { downloadTicketBundles, saveBlob } from '@/lib/ticketDownloads';
import { formatMoney } from '@/lib/currency';
import { formatTicketDateTime } from '@/lib/ticketReceipt';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TablePagination } from '@/components/TablePagination';
import type { TicketSale } from '@/types';
import { toast } from 'sonner';

export function GeneratedTicketHistory() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<TicketSale | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['generated-ticket-history', page],
    queryFn: () => apiClient.sales.getSales({ generatedHistory: true, page, limit: 25 }),
  });
  const download = async (ids: string[]) => {
    setBusy(true);
    try {
      if (ids.length === 1) saveBlob(await apiClient.ticketDocs.ticketPdfBytes(ids[0]!), `${ids[0]}.pdf`);
      else await downloadTicketBundles(ids, apiClient.ticketDocs.ticketBundlePdf);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Download failed'); }
    finally { setBusy(false); }
  };
  return <Card>
    <CardHeader><CardTitle>Generated / Sold Ticket History</CardTitle></CardHeader>
    <CardContent>
      {isLoading ? <p>Loading history…</p> : isError ? <div role="alert">Could not load ticket history. <Button variant="link" onClick={() => refetch()}>Try again</Button></div> : !data?.data.length ? <p>No generated or sold tickets yet.</p> : <div className="space-y-3">
        {data.data.map(sale => <button key={sale._id} type="button" className="w-full rounded-md border p-4 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600" onClick={() => setSelected(sale)}>
          <div className="flex flex-wrap justify-between gap-2"><strong>{sale.customerName}</strong><span>{new Date(sale.soldAt || sale.createdAt).toLocaleString()}</span></div>
          <div className="mt-2 text-sm text-slate-600">{sale.customerEmail || 'No email'} · {sale.customerPhone || 'No phone'}</div>
          <div className="mt-1 text-sm">{sale.event?.name} · {[...new Set((sale.ticketIds || []).map(t => t.ticketType).filter(Boolean))].join(', ')} · {sale.quantity} tickets</div>
          <div className="mt-1 text-sm">{formatTicketDateTime(sale.event?.startTime, sale.event?.endTime)}</div>
          <div className="mt-1 text-sm">{sale.totalAmount === 0 ? 'Complimentary' : `Sold · ${formatMoney(sale.totalAmount, sale.currency ?? 'SZL', { space: true })}`} · Tickets: {[...new Set((sale.ticketIds || []).map(t => t.status))].join(', ') || 'Unavailable'}</div>
        </button>)}
        <TablePagination page={page} totalPages={data.pagination.pages} total={data.pagination.total} itemLabel="transaction" onPageChange={setPage} busy={isFetching} />
      </div>}
    </CardContent>
    <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Transaction tickets</DialogTitle></DialogHeader>
        {selected && <div className="space-y-3">
          <p>{selected.customerName} · {selected.event?.name}</p>
          <p>{formatTicketDateTime(selected.event?.startTime, selected.event?.endTime)}</p>
          {selected.ticketIds?.length ? <>
            <Button disabled={busy} onClick={() => download(selected.ticketIds!.map(t => t.ticketId))}>Download all tickets</Button>
            {selected.ticketIds.map(t => <div key={t.ticketId} className="rounded border p-3 space-y-1">
              <p className="font-medium">{t.customerName || selected.customerName} · {t.ticketType}</p>
              <p className="text-sm break-all">{t.ticketId} · {new Date(t.createdAt).toLocaleString()} · {t.status}</p>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => download([t.ticketId])}>Download ticket</Button>
            </div>)}
          </> : <p>Ticket details are unavailable for this transaction.</p>}
        </div>}
      </DialogContent>
    </Dialog>
  </Card>;
}
