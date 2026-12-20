import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GrowthTier } from "@/types/growthWallet";
import { GrowthEventSelector } from "./GrowthEventSelector";
import { useGrowthEventSelection } from "./useGrowthEventSelection";
import { LiveActivityLedger } from "./LiveActivityLedger";
import { LiveAudience } from "./LiveAudience";
import { EventRedemptions } from "./EventRedemptions";
import { GrowthDevAdmin } from "./GrowthDevAdmin";
import { Panel } from "./WalletUI";
import { tabs } from "./navigation";

type LevelsResponse = {organizers: Array<{organizer: {id: string; name: string}; level: {current: string; tickets: number; next: string | null; nextTickets: number | null; progress: number; benefits: GrowthTier; tiers: GrowthTier[]}; points: number; lastLevelChange: string | null; eventContribution: {qualifyingTickets: number; ticketPoints: number; contributionPoints: number} | null}>; page: number; hasMore: boolean};
function AdminLevels({eventId}: {eventId?: string}) {
  const [page, setPage] = useState(1);
  const query = useQuery({queryKey: ["growth-wallet", "admin-levels", eventId, page], queryFn: () => apiClient.growthWallet.admin<LevelsResponse>(`/levels?${new URLSearchParams({page: String(page), ...(eventId ? {eventId} : {})})}`), retry: false});
  if (query.isPending) return <p role="status">Loading organizer levels…</p>;
  if (query.isError) return <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry levels</Button></div>;
  return <Panel title="Organizer levels" eyebrow="Overall organizer qualification">
    {eventId && <p>Levels and overall points describe the organizer’s account. Event contribution is shown separately. Level history is not available.</p>}
    {query.data.organizers.length === 0 ? <p>No organizers found.</p> : query.data.organizers.map(({organizer, level, points, eventContribution}) => <section key={organizer.id} className="gw-panel"><h3>{organizer.name} · {level.current}</h3><p>{level.tickets.toLocaleString()} qualifying tickets · {points.toLocaleString()} overall points</p><p>{level.next ? `${level.progress.toFixed(1)}% toward ${level.next} (${level.nextTickets?.toLocaleString()} tickets)` : "Highest level reached"}</p>{eventContribution && <p>Event contribution: {eventContribution.qualifyingTickets.toLocaleString()} qualifying tickets · {eventContribution.ticketPoints.toLocaleString()} ticket points · {eventContribution.contributionPoints.toLocaleString()} contribution points</p>}<p>Current level multiplier: {level.benefits.multiplierBps / 10000}×</p><p>Qualification: {level.tiers.map(tier => `${tier.name} ${tier.tickets.toLocaleString()} tickets`).join(" · ")}</p></section>)}
    <div className="gw-event-pages"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>Next</Button></div>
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
      <TabsContent value="earnings" className="gw-tab-content">{event ? <><Panel title="Event earnings"><p>Event earnings totals and charts are unavailable in this report.</p></Panel><LiveActivityLedger key={event._id} ownerId={adminId} eventId={event._id} /></> : <p role="alert">All Events earnings reporting is unavailable.</p>}</TabsContent>
      <TabsContent value="audience" className="gw-tab-content">{event ? <LiveAudience key={event._id} ownerId={adminId} eventId={event._id} /> : <p role="alert">All Events audience reporting is unavailable.</p>}</TabsContent>
      <TabsContent value="redeem" className="gw-tab-content">{event ? <EventRedemptions key={event._id} eventId={event._id} /> : <p role="alert">All Events redemption reporting is unavailable.</p>}</TabsContent>
      <TabsContent value="levels" className="gw-tab-content"><AdminLevels key={event?._id ?? "all"} eventId={event?._id} /></TabsContent>
      <TabsContent value="settings" className="gw-tab-content"><p>These settings apply to the entire Growth Wallet programme, regardless of the selected event.</p><GrowthDevAdmin /></TabsContent>
    </Tabs>
  </div></div>;
}
