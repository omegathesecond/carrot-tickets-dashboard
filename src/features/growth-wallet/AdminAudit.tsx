import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/currency";
import { Panel } from "./WalletUI";

type AuditPage = {entries: Array<{id: string; actorId: string; eventId: string; targetId: string; currency: "SZL" | "ZAR"; previousAmount: number; amount: number; createdAt: string}>; page: number; hasMore: boolean};
export function AdminAudit({eventId}: {eventId?: string}) {
  const [page, setPage] = useState(1);
  const query = useQuery({queryKey: ["growth-wallet", "audit", eventId, page], queryFn: () => apiClient.growthWallet.admin<AuditPage>(`/audit?${new URLSearchParams({page: String(page), ...(eventId ? {eventId} : {})})}`), retry: false});
  return <Panel title="Settlement refund audit" eyebrow={eventId ? "Selected event" : "All events"}>
    <p>Refund changes recorded after audit tracking was introduced. Policy changes and reward fulfilment have their own policy and earnings histories.</p>
    {query.isPending ? <p role="status">Loading audit history…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry audit history</Button></div> : <>
      {query.data.entries.length === 0 ? <p>No recorded settlement refund changes.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Date (UTC)</th><th>Actor</th><th>Event</th><th>Settlement</th><th>Refund changed</th></tr></thead><tbody>{query.data.entries.map(row => <tr key={row.id}><td>{new Date(row.createdAt).toLocaleString("en-GB", {timeZone: "UTC"})}</td><td>{row.actorId}</td><td>{row.eventId}</td><td>{row.targetId}</td><td>{formatMoney(row.previousAmount / 100, row.currency, {decimals: 2})} → {formatMoney(row.amount / 100, row.currency, {decimals: 2})}</td></tr>)}</tbody></table></div>}
      <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>}
  </Panel>;
}
