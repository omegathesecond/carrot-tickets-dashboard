import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";

export function EventRedemptions({ eventId }: {eventId?: string}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalid = Boolean(from && to && from > to);
  const params = {page, status: status || undefined, from: from || undefined, to: to || undefined};
  const query = useQuery({queryKey: ["growth-wallet", "event-redemptions", eventId, params], queryFn: () => apiClient.growthWallet.adminRedemptions(eventId, params), enabled: !invalid, retry: false});
  const change = (action: () => void) => { action(); setPage(1); };
  return <Panel title={eventId ? "Event redemptions" : "All redemptions"} eyebrow={eventId ? "Requests for this event" : "Requests across organizers"}>
    <p>Redeemable balances belong to the organizer’s overall account and cannot be attributed to an individual event.</p>
    <div className="gw-ledger-tools">
      <label>Status <select value={status} onChange={e => change(() => setStatus(e.target.value))}><option value="">All statuses</option><option value="reserved">Pending fulfilment</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select></label>
      <label>From <input type="date" value={from} onChange={e => change(() => setFrom(e.target.value))} /></label>
      <label>To <input type="date" value={to} onChange={e => change(() => setTo(e.target.value))} /></label>
    </div>
    {invalid ? <p role="alert">The start date must be on or before the end date.</p> : query.isPending ? <p role="status">Loading redemption history…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry redemptions</Button></div> : <>
      <p className="gw-note">Dates use {query.data.timeZone}. Totals are separated by reward asset.</p>
      {query.data.totals.map(total => <p key={`${total.status}:${total.asset}`}>{total.status}: {total.count} · {rewardAmount(total.amount, total.asset)}</p>)}
      {query.data.total === 0 ? <p>No matching redemption requests.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Requested</th><th>Reward</th><th>Amount</th><th>Fulfilment</th></tr></thead><tbody>{query.data.requests.map(item => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("en-GB", {timeZone: query.data.timeZone})}</td><td>{item.offerName}{!eventId && <p>{item.organizer.name || "Organizer unavailable"}</p>}</td><td>{rewardAmount(item.amount, item.asset)}</td><td>{item.status}{item.completionReference && <p>Reference: {item.completionReference}</p>}</td></tr>)}</tbody></table></div>}
      <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={page * query.data.limit >= query.data.total} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>}
  </Panel>;
}
