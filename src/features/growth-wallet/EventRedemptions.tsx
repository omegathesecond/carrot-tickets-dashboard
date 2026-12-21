import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";

function FulfilmentAction({vendorId, id}: {vendorId: string; id: string}) {
  const [reference, setReference] = useState("");
  const cache = useQueryClient();
  const fulfil = useMutation({mutationFn: () => apiClient.growthWallet.fulfil(vendorId, id, reference), onSuccess: async () => {setReference(""); await cache.invalidateQueries({queryKey: ["growth-wallet"]});}});
  return <details><summary>Review fulfilment</summary><form onSubmit={e => {e.preventDefault(); fulfil.mutate();}}><label>Fulfilment reference<input required minLength={10} maxLength={200} value={reference} onChange={e => setReference(e.target.value)} /></label><p>Confirm only after the service has been fulfilled. This records the fulfilment against the organizer’s rewards.</p><Button type="submit" disabled={fulfil.isPending}>Confirm fulfilment</Button></form>{fulfil.isError && <p role="alert">{fulfil.error.message}</p>}{fulfil.isSuccess && <p role="status">Fulfilment recorded.</p>}</details>;
}
export function EventRedemptions({ eventId, eventOrganizer }: {eventId?: string; eventOrganizer?: {id: string; name: string}}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [organizer, setOrganizer] = useState<{id: string; name: string} | null>(null);
  const [organizerSearch, setOrganizerSearch] = useState("");
  const [organizerPage, setOrganizerPage] = useState(1);
  const [chooserOpen, setChooserOpen] = useState(false);
  const organizers = useQuery({queryKey: ["growth-wallet", "event-search", organizerSearch, organizerPage], queryFn: () => apiClient.growthWallet.searchEvents(organizerSearch, organizerPage), enabled: chooserOpen && !eventId, retry: false});
  const balanceOrganizer = eventId ? eventOrganizer : organizer;
  const balances = useQuery({queryKey: ["growth-wallet", "redemption-balances", balanceOrganizer?.id], queryFn: () => apiClient.growthWallet.adminEarnings(undefined, {organizerId: balanceOrganizer?.id}), enabled: !eventId || Boolean(eventOrganizer?.id), retry: false});
  const invalid = Boolean(from && to && from > to);
  const params = {page, organizerId: organizer?.id, status: status || undefined, from: from || undefined, to: to || undefined};
  const query = useQuery({queryKey: ["growth-wallet", "event-redemptions", eventId, params], queryFn: () => apiClient.growthWallet.adminRedemptions(eventId, params), enabled: !invalid, retry: false});
  const change = (action: () => void) => { action(); setPage(1); };
  return <Panel title={eventId ? "Event redemptions" : "All redemptions"} eyebrow={eventId ? "Requests for this event" : "Requests across organizers"}>
    {eventId && !eventOrganizer ? <p role="alert">The event organizer is unavailable, so its overall balances cannot be displayed.</p> : balances.isPending ? <p role="status">Loading current balances…</p> : balances.isError ? <div role="alert"><p>{balances.error.message}</p><Button variant="outline" onClick={() => balances.refetch()}>Retry balances</Button></div> : balances.data.balances === null ? <p role="alert">Current balances are unavailable.</p> : <div><h3>{balanceOrganizer ? `Overall balances for ${balanceOrganizer.name}` : "Current balances across organizers"}</h3><p>These are overall organizer-wide balances, not amounts attributable to this event. They are unaffected by status or date filters.</p>{balances.data.balances.length === 0 ? <p>No reward balances.</p> : balances.data.balances.map(balance => <p key={balance.asset}>{balance.asset}: available {rewardAmount(balance.available, balance.asset)} · reserved {rewardAmount(balance.reserved, balance.asset)} · debt {rewardAmount(balance.debt, balance.asset)}</p>)}</div>}
    <p>Rejected requests are not recorded as a separate status.</p>
    {!eventId && <div><p>Organizer: {organizer?.name ?? "All organizers"}</p><Button variant="outline" aria-expanded={chooserOpen} onClick={() => setChooserOpen(!chooserOpen)}>{chooserOpen ? "Close organizer search" : "Filter by organizer"}</Button>{organizer && <Button variant="outline" onClick={() => change(() => setOrganizer(null))}>All organizers</Button>}
      {chooserOpen && <div><label>Search organizers <input value={organizerSearch} onChange={e => {setOrganizerSearch(e.target.value); setOrganizerPage(1);}} maxLength={100} /></label>{organizers.isPending ? <p role="status">Loading organizers…</p> : organizers.isError ? <div role="alert"><p>{organizers.error.message}</p><Button variant="outline" onClick={() => organizers.refetch()}>Retry organizers</Button></div> : <><ul>{[...new Map(organizers.data.events.filter(e => e.vendorId).map(e => [e.vendorId!._id, e.vendorId!])).values()].map(vendor => <li key={vendor._id}><button type="button" onClick={() => {change(() => setOrganizer({id: vendor._id, name: vendor.businessName})); setChooserOpen(false);}}>{vendor.businessName}</button></li>)}</ul>{organizers.data.events.length === 0 && <p>No organizers found.</p>}<div className="gw-event-pages"><Button variant="outline" disabled={organizerPage === 1} onClick={() => setOrganizerPage(organizerPage - 1)}>Previous</Button><span>Page {organizerPage}</span><Button variant="outline" disabled={!organizers.data.hasMore} onClick={() => setOrganizerPage(organizerPage + 1)}>Next</Button></div></>}</div>}
    </div>}
    <div className="gw-ledger-tools">
      <label>Status <select value={status} onChange={e => change(() => setStatus(e.target.value))}><option value="">All statuses</option><option value="reserved">Pending fulfilment</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option></select></label>
      <label>From <input type="date" value={from} onChange={e => change(() => setFrom(e.target.value))} /></label>
      <label>To <input type="date" value={to} onChange={e => change(() => setTo(e.target.value))} /></label>
    </div>
    {invalid ? <p role="alert">The start date must be on or before the end date.</p> : query.isPending ? <p role="status">Loading redemption history…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry redemptions</Button></div> : <>
      <p className="gw-note">Dates use {query.data.timeZone}. Totals are separated by reward asset.</p>
      {query.data.totals.map(total => <p key={`${total.status}:${total.asset}`}>{total.status}: {total.count} · {rewardAmount(total.amount, total.asset)}</p>)}
      {query.data.total === 0 ? <p>No matching redemption requests.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Requested</th><th>Reward</th><th>Amount</th><th>Fulfilment</th><th>Actions</th></tr></thead><tbody>{query.data.requests.map(item => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("en-GB", {timeZone: query.data.timeZone})}</td><td>{item.offerName}{!eventId && <p>{item.organizer.name || "Organizer unavailable"}</p>}</td><td>{rewardAmount(item.amount, item.asset)}</td><td>{item.status}{item.completionReference && <p>Reference: {item.completionReference}</p>}</td><td>{item.status === "reserved" && <FulfilmentAction vendorId={item.organizer.id} id={item.id} />}</td></tr>)}</tbody></table></div>}
      <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={page * query.data.limit >= query.data.total} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>}
  </Panel>;
}
