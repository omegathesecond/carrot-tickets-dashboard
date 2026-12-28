import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { TrendChart } from "./WalletCharts";
import { rewardAmount } from "./rewardAmount";
import { LiveActivityLedger } from "./LiveActivityLedger";
import { EventSettlements } from "./EventSettlements";
import type { GrowthAsset } from "@/types/growthWallet";

export function EventEarnings({eventId, adminId}: {eventId?: string; adminId: string}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<GrowthAsset | "">("");
  const invalid = Boolean(from && to && from > to);
  const query = useQuery({queryKey: ["growth-wallet", "event-summary", eventId, from, to], queryFn: () => apiClient.growthWallet.adminEarnings(eventId, {from: from || undefined, to: to || undefined}), enabled: !invalid, retry: false});
  const asset = selectedAsset && query.data?.totals.some(row => row.asset === selectedAsset) ? selectedAsset : query.data?.totals[0]?.asset;
  const total = query.data?.totals.find(row => row.asset === asset);
  return <>
    <div className="gw-ledger-tools"><label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>
    {invalid ? <p role="alert">The start date must be on or before the end date.</p> : query.isPending ? <p role="status">Loading event earnings…</p> : query.isError ? <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry earnings</Button></div> : <>
      <Panel title={eventId ? "Event earnings" : "All Events earnings"} eyebrow={`Net rewards · ${query.data.timeZone}`}>
        {query.data.balances === null ? <p>Available balances belong to the organizer’s overall account and cannot be attributed to an individual event.</p> : <div><h3>Current balances across organizers</h3><p className="gw-note">Current balances are reconciled and do not change with the date filter. Debts are shown separately.</p>{query.data.balances.length === 0 ? <p>No reward balances.</p> : query.data.balances.map(balance => <p key={balance.asset}>{balance.asset}: available {rewardAmount(balance.available, balance.asset)} · reserved {rewardAmount(balance.reserved, balance.asset)} · pending {rewardAmount(balance.pending, balance.asset)} · debt {rewardAmount(balance.debt, balance.asset)}</p>)}</div>}
        {!total ? <p>No qualifying earnings in this period.</p> : <>
          <label>Reward asset <select aria-label="Event earnings asset" value={asset} onChange={e => setSelectedAsset(e.target.value as GrowthAsset)}>{query.data.totals.map(row => <option key={row.asset} value={row.asset}>{row.asset}</option>)}</select></label>
          <div className="gw-four-stats"><p>{from || to ? "Net rewards in period" : "Lifetime rewards"}: {rewardAmount(total.net, total.asset)}</p><p>Pending: {rewardAmount(total.pending, total.asset)}</p><p>Reversed: {rewardAmount(total.reversed, total.asset)}</p><p>This month in period: {rewardAmount(total.thisMonth, total.asset)}</p></div>
          <h3>Earnings by source</h3>{query.data.sources.filter(row => row.asset === asset).map(row => <p key={row.category}>{row.category}: {rewardAmount(row.net, row.asset)}</p>)}
          <h3>Earnings trend</h3><TrendChart months={12} data={query.data.months.filter(row => row.asset === asset).map(row => ({month: row.month, rewards: row.net}))} formatValue={value => rewardAmount(value, total.asset)} label={`Earnings trend for ${asset}`} />
        </>}
      </Panel>
    </>}
    <LiveActivityLedger key={eventId ?? "all"} ownerId={adminId} admin eventId={eventId} dateRange={{from, to}} />
    <EventSettlements key={`${eventId ?? "all"}:${from}:${to}`} eventId={eventId} from={from} to={to} />
  </>;
}
