import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GrowthTier } from "@/types/growthWallet";
import { GrowthEventSelector } from "./GrowthEventSelector";
import { useGrowthEventSelection } from "./useGrowthEventSelection";
import { EventEarnings } from "./EventEarnings";
import { LiveAudience } from "./LiveAudience";
import { EventRedemptions } from "./EventRedemptions";
import { GrowthDevAdmin } from "./GrowthDevAdmin";
import { AdminAudit } from "./AdminAudit";
import { Panel } from "./WalletUI";
import { tabs } from "./navigation";

type LevelsResponse = {organizers: Array<{organizer: {id: string; name: string}; level: {current: string; tickets: number; next: string | null; nextTickets: number | null; progress: number; benefits: GrowthTier; tiers: GrowthTier[]}; points: number; lastLevelChange: string | null; eventContribution: {qualifyingTickets: number; ticketPoints: number; contributionPoints: number} | null}>; page: number; hasMore: boolean};
function AdminLevels({eventId}: {eventId?: string}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const query = useQuery({queryKey: ["growth-wallet", "admin-levels", eventId, page, search], queryFn: () => apiClient.growthWallet.admin<LevelsResponse>(`/levels?${new URLSearchParams({page: String(page), search, ...(eventId ? {eventId} : {})})}`), retry: false});
  return <Panel title="Organizer levels" eyebrow="Overall organizer qualification">
    {eventId && <p>Levels and overall points describe the organizer’s account. Event contribution is shown separately. Level history is not available.</p>}
    <label>Search organizers <input value={search} maxLength={100} onChange={e => {setSearch(e.target.value); setPage(1);}} placeholder="Organizer name" /></label>
    {query.isPending ? <p role="status">Loading organizer levels…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry levels</Button></div> : <>
      {query.data.organizers.length === 0 ? <p>No organizers found.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Organizer</th><th>Current level</th><th>Overall points</th><th>Progress</th><th>Qualifying tickets</th><th>Last level change</th></tr></thead><tbody>{query.data.organizers.map(({organizer, level, points, lastLevelChange, eventContribution}) => <tr key={organizer.id}>
        <td><details open={eventId ? true : undefined}><summary>{organizer.name}</summary>{eventContribution && <p>Event contribution: {eventContribution.qualifyingTickets.toLocaleString()} qualifying tickets · {eventContribution.ticketPoints.toLocaleString()} ticket points · {eventContribution.contributionPoints.toLocaleString()} contribution points</p>}<p>Current benefits: {level.benefits.multiplierBps / 10000}× points · {level.benefits.marketingCreditCents / 100} marketing credit in the qualifying event’s currency · {level.benefits.cashlessDiscountBps / 100}% cashless discount</p><p>Qualification: {level.tiers.map(tier => `${tier.name} ${tier.tickets.toLocaleString()} tickets`).join(" · ")}</p></details></td>
        <td>{level.current}</td><td>{points.toLocaleString()}</td><td>{level.next ? `${level.progress.toFixed(1)}% toward ${level.next}` : "Highest level reached"}</td><td>{level.tickets.toLocaleString()}</td><td>{lastLevelChange ? new Date(lastLevelChange).toLocaleDateString() : "Not recorded"}</td>
      </tr>)}</tbody></table></div>}
      <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>Next</Button></div>
    </>}
  </Panel>;
}
export function AdminGrowthWallet({adminId}: {adminId: string}) {
  const [event, selectEvent] = useGrowthEventSelection(adminId);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "settings" ? "settings" : tabs.find(([value]) => value === params.get("tab"))?.[0] ?? "earnings";
  const navigate = (value: string) => setParams(previous => {const next = new URLSearchParams(previous); next.set("tab", value); return next;});
  return <div className="gw"><div className="gw-content">
    <header className="gw-heading"><div><p className="gw-eyebrow">Super Admin</p><h1>Growth Wallet</h1></div></header>
    <GrowthEventSelector selected={event} onSelect={selectEvent} />
    <Tabs value={tab} onValueChange={navigate}><div className="gw-tabs-scroll"><TabsList className="gw-tabs">{tabs.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}<TabsTrigger value="settings">Settings</TabsTrigger></TabsList></div>
      <TabsContent value="earnings" className="gw-tab-content"><EventEarnings key={event?._id ?? "all"} adminId={adminId} eventId={event?._id} /></TabsContent>
      <TabsContent value="audience" className="gw-tab-content"><LiveAudience key={event?._id ?? "all"} ownerId={adminId} admin eventId={event?._id} eventName={event?.name} organizerName={event?.vendorId?.businessName} /></TabsContent>
      <TabsContent value="redeem" className="gw-tab-content"><EventRedemptions key={event?._id ?? "all"} eventId={event?._id} eventOrganizer={event?.vendorId ? {id: event.vendorId._id, name: event.vendorId.businessName} : undefined} /></TabsContent>
      <TabsContent value="levels" className="gw-tab-content"><AdminLevels key={event?._id ?? "all"} eventId={event?._id} /></TabsContent>
      <TabsContent value="settings" className="gw-tab-content"><p>These settings apply to the entire Growth Wallet programme, regardless of the selected event.</p>{event && <p>Selected event information: {event.name} · {event.vendorId?.businessName || "Organizer unavailable"} · {event.status} · {event.currency}. No event-specific settings are available here.</p>}<GrowthDevAdmin /><AdminAudit key={event?._id ?? "all"} eventId={event?._id} /></TabsContent>
    </Tabs>
  </div></div>;
}
