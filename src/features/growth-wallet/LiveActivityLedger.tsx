import { useReportingPreferences } from "./useReportingPreferences";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Panel } from "./WalletUI";
import { rewardAmount } from "./rewardAmount";
import type { GrowthAsset, GrowthActivityParams } from "@/types/growthWallet";

const sources = [["", "All"], ["users", "Users"], ["tickets", "Tickets"], ["accommodation", "Accommodation"], ["transport", "Transport"], ["experiences", "Experiences"], ["services", "Services"], ["bonuses", "Bonuses"], ["reversals", "Reversals"], ["redeemed", "Redeemed"]] as const;
export function LiveActivityLedger({ ownerId, eventId, dateRange, admin = false }: { ownerId: string; eventId?: string; admin?: boolean; dateRange?: {from: string; to: string} }) {
  const [page, setPage] = useState(1);
  const [asset, setAsset] = useState<GrowthAsset | "">("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState<GrowthActivityParams["source"]>(undefined);
  const [sort, setSort] = useState<NonNullable<GrowthActivityParams["sort"]>>("newest");
  const [search, setSearch] = useState("");
  const [localFrom, setFrom] = useState("");
  const [localTo, setTo] = useState("");
  const from = dateRange?.from ?? localFrom;
  const to = dateRange?.to ?? localTo;
  useEffect(() => setPage(1), [eventId, from, to]);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const preferences = useReportingPreferences(ownerId, !admin).data?.preferences;
  const timeZone = preferences?.timeZone;
  const params = { page, asset: asset || undefined, limit: 10, status: status || undefined, source, sort, search, from: from || undefined, to: to || undefined, timeZone };
  const invalidDates = Boolean(from && to && from > to);
  const query = useQuery({ queryKey: ["growth-wallet", ownerId, "activity", admin, eventId, params], queryFn: () => admin ? apiClient.growthWallet.adminActivity(eventId, params) : apiClient.growthWallet.activity(params), enabled: !invalidDates && Boolean(admin || preferences), refetchInterval: 30000 });
  function change(action: () => void) { action(); setPage(1); }
  async function download() {
    setExportError(""); setExporting(true);
    try { await (admin ? apiClient.growthWallet.exportAdminActivity(eventId, params) : apiClient.growthWallet.export(params)); }
    catch (e) { setExportError(e instanceof Error ? e.message : "Earnings export failed"); }
    finally { setExporting(false); }
  }
  const filtered = Boolean(source || status || asset || search || from || to);
  if (!admin && !preferences) return null;
  const displayTimeZone = admin ? query.data?.timeZone : timeZone;
  return <Panel title="Earnings History" eyebrow={displayTimeZone ? `Reward activity · ${displayTimeZone}` : "Reward activity"} action={<Button variant="outline" disabled={exporting || invalidDates} onClick={download}><Download size={14} />{exporting ? "Exporting…" : "Export CSV"}</Button>}>
    <div className="gw-chips" aria-label="Filter earnings by source">{sources.map(([value, label]) => <button key={value} aria-pressed={(source || "") === value} onClick={() => change(() => setSource(value || undefined))}>{label}</button>)}</div>
    <div className="gw-ledger-tools">
      <label className="gw-search"><Search size={15} /><input aria-label="Search rewards ledger" placeholder="Search event, sale or note…" value={search} onChange={e => change(() => setSearch(e.target.value))} /></label>
      <label>Status <select aria-label="Reward status" value={status} onChange={e => change(() => setStatus(e.target.value))}><option value="">All statuses</option>{["pending", "cleared", "reserved", "redeemed", "reversed", "released"].map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
      <label>Reward asset <select aria-label="Ledger reward asset" value={asset} onChange={e => change(() => { setAsset(e.target.value as GrowthAsset | ""); if (!e.target.value && (sort === "highest" || sort === "lowest")) setSort("newest"); })}><option value="">All assets</option><option value="points">Carrot Points</option>{(["marketing", "cashless", "supplier", "ticket-fee"] as const).flatMap(b => (["SZL", "ZAR"] as const).map(c => <option key={`${b}:${c}`} value={`${b}:${c}`}>{b} · {c}</option>))}</select></label>
      {!dateRange && <label>From <input aria-label="Ledger from date" type="date" value={from} onChange={e => change(() => setFrom(e.target.value))} /></label>}
      {!dateRange && <label>To <input aria-label="Ledger to date" type="date" value={to} onChange={e => change(() => setTo(e.target.value))} /></label>}
      <label>Sort <select aria-label="Sort earnings history" value={sort} onChange={e => change(() => setSort(e.target.value as typeof sort))}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="highest" disabled={!asset}>Highest reward first</option><option value="lowest" disabled={!asset}>Lowest reward first</option></select></label>
    </div>
    {invalidDates ? <p role="alert">The start date must be on or before the end date.</p> : query.isError ? <div role="alert" className="gw-error"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Retry ledger</Button></div> : query.isPending ? <p role="status">Loading earnings history…</p> : <>
        <div className="gw-table-scroll"><table><thead><tr><th>Date</th><th>Activity</th><th>Source</th><th>Reward</th><th>Status</th><th>More actions</th></tr></thead><tbody>{query.data.total === 0 && <tr><td colSpan={6} className="gw-history-empty">{filtered ? "No matching rewards." : "No qualifying rewards yet."}</td></tr>}{query.data.entries.map(e => <tr key={e.id}>
          <td>{new Date(e.createdAt).toLocaleString("en-GB", { timeZone: displayTimeZone })}</td>
          <td><b>{e.eventName}</b><p>{e.note}</p></td>
          <td className="gw-source-name">{e.source.replaceAll("-", " ")}</td>
          <td className={e.kind === "reversal" ? "gw-negative" : "gw-positive"}>{e.kind === "reversal" ? "−" : ""}{rewardAmount(e.amount, e.asset)}</td>
          <td><span className={`gw-status ${e.status === "reversed" ? "gw-reversed" : e.status === "reserved" || e.status === "pending" ? "gw-pending" : "gw-cleared"}`}>{e.status[0].toUpperCase() + e.status.slice(1)}</span></td>
          <td><details><summary>View details</summary><small>Reference: {e.id}</small>{e.saleRef && <small>Sale: {e.saleRef}</small>}{e.roles?.length ? <small>{e.roles.join(", ")}</small> : null}{e.postings.filter(p => p.account !== "programme").map(p => <small key={p.account}>{p.account}: {p.delta < 0 ? "−" : "+"}{rewardAmount(Math.abs(p.delta), e.asset)}</small>)}</details></td>
        </tr>)}</tbody></table></div>
        <div className="gw-pagination"><span>{query.data.total} entries · page {page} of {Math.max(1, Math.ceil(query.data.total / 10))}</span><div><Button variant="outline" size="icon" aria-label="Previous ledger page" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} /></Button><Button variant="outline" size="icon" aria-label="Next ledger page" disabled={page * 10 >= query.data.total} onClick={() => setPage(page + 1)}><ChevronRight size={15} /></Button></div></div>
    </>}
    {exportError && <p role="alert">{exportError}</p>}
  </Panel>;
}
