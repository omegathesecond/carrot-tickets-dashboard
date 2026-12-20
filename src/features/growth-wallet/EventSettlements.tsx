import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/currency";
import { Panel } from "./WalletUI";

type SettlementPage = {timeZone: string; total: number; page: number; limit: number; settlements: Array<{id: string; eventName: string; reference: string; category: string; currency: "SZL" | "ZAR"; spendCents: number; refundedCents: number; status: string; purchasedAt: string; evidence: string}>};
export function EventSettlements({eventId, from, to}: {eventId?: string; from: string; to: string}) {
  const [page, setPage] = useState(1);
  const invalid = Boolean(from && to && from > to);
  const params = new URLSearchParams({page: String(page), ...(eventId ? {eventId} : {}), ...(from ? {from} : {}), ...(to ? {to} : {})});
  const query = useQuery({queryKey: ["growth-wallet", "admin-settlements", eventId, from, to, page], queryFn: () => apiClient.growthWallet.admin<SettlementPage>(`/settlements?${params}`), enabled: !invalid, retry: false});
  return <Panel title="Verified service settlements" eyebrow="Recorded service evidence">
    {invalid ? <p role="alert">The start date must be on or before the end date.</p> : query.isPending ? <p role="status">Loading settlements…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry settlements</Button></div> : <>
      <p className="gw-note">Dates use {query.data.timeZone}. Amounts are shown in each settlement’s own currency.</p>
      {query.data.total === 0 ? <p>No verified settlements in this period.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Date</th><th>Event</th><th>Service</th><th>Net spend</th><th>Status</th><th>Evidence</th></tr></thead><tbody>{query.data.settlements.map(row => <tr key={row.id}><td>{new Date(row.purchasedAt).toLocaleString("en-GB", {timeZone: query.data.timeZone})}</td><td>{row.eventName}</td><td>{row.category}</td><td>{formatMoney((row.spendCents - row.refundedCents) / 100, row.currency, {decimals: 2})}</td><td>{row.status}</td><td><details><summary>{row.reference}</summary><p>{row.evidence}</p></details></td></tr>)}</tbody></table></div>}
      <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={page * query.data.limit >= query.data.total} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>}
  </Panel>;
}
