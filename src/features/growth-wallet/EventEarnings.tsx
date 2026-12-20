import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { TrendChart } from "./WalletCharts";
import { rewardAmount } from "./rewardAmount";
import { LiveActivityLedger } from "./LiveActivityLedger";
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
        <p>{eventId ? "Available balances belong to the organizer’s overall account and cannot be attributed to an individual event." : "Current available balances are unavailable in this report."}</p>
        {!total ? <p>No qualifying earnings in this period.</p> : <>
          <label>Reward asset <select aria-label="Event earnings asset" value={asset} onChange={e => setSelectedAsset(e.target.value as GrowthAsset)}>{query.data.totals.map(row => <option key={row.asset} value={row.asset}>{row.asset}</option>)}</select></label>
          <div className="gw-four-stats"><p>{from || to ? "Net rewards in period" : "Lifetime rewards"}: {rewardAmount(total.net, total.asset)}</p><p>Pending: {rewardAmount(total.pending, total.asset)}</p><p>Reversed: {rewardAmount(total.reversed, total.asset)}</p><p>This month in period: {rewardAmount(total.thisMonth, total.asset)}</p></div>
          <h3>Earnings by source</h3>{query.data.sources.filter(row => row.asset === asset).map(row => <p key={row.category}>{row.category}: {rewardAmount(row.net, row.asset)}</p>)}
          <h3>Earnings trend</h3><TrendChart months={12} data={query.data.months.filter(row => row.asset === asset).map(row => ({month: row.month, rewards: row.net}))} formatValue={value => rewardAmount(value, total.asset)} label={`Earnings trend for ${asset}`} />
        </>}
      </Panel>
    </>}
    <LiveActivityLedger key={eventId ?? "all"} ownerId={adminId} admin eventId={eventId} dateRange={{from, to}} />
  </>;
}
