import { useEffect, useState } from "react";
import { useReportingPreferences } from "./useReportingPreferences";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Users, Activity, Gift, Wallet, UserPlus, Ticket, BedDouble, Bus, Sparkles, Utensils, Layers, Circle } from "lucide-react";
import { apiClient } from "@/lib/api";
import type { GrowthWalletData } from "@/types/growthWallet";
import { Button } from "@/components/ui/button";
import { Panel, Stat } from "./WalletUI";
import { Breakdown, TrendChart } from "./WalletCharts";
import { GrowthAttribution } from "./GrowthBenefits";
import { formatMoney } from "@/lib/currency";
import { rewardAmount } from "./rewardAmount";

const categories = [
  ["ticketing", "Ticketing", Ticket, "#ff7518"], ["accommodation", "Accommodation", BedDouble, "#9c3ceb"],
  ["transport", "Transport", Bus, "#248dc1"], ["experiences", "Experiences", Sparkles, "#ef4c91"],
  ["restaurants", "Restaurants", Utensils, "#d89a13"], ["services", "Services", Layers, "#26836a"], ["other", "Other", Circle, "#68738a"],
] as const;
export function LiveAudience({ ownerId, data, eventId, eventName, organizerName, admin = false }: {ownerId: string; data?: GrowthWalletData; eventId?: string; eventName?: string; organizerName?: string; admin?: boolean}) {
  const preferenceQuery = useReportingPreferences(ownerId, !admin);
  const preferences = preferenceQuery.data?.preferences;
  const [selectedCurrency, setSelectedCurrency] = useState<"SZL" | "ZAR" | null>(null);
  useEffect(() => setSelectedCurrency(null), [preferences?.currency]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalidDates = Boolean(from && to && from > to);
  const [months, setMonths] = useState(6);
  const [linkPage, setLinkPage] = useState(1);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const query = useQuery({queryKey: ["growth-wallet", ownerId, "audience", preferences?.timeZone, preferences?.currency, admin, eventId, linkPage, from, to, selectedCurrency], queryFn: () => admin ? apiClient.growthWallet.adminAudience(eventId, linkPage, {from, to, currency: selectedCurrency ?? undefined}) : apiClient.growthWallet.audience(), enabled: Boolean((admin || preferences) && !invalidDates), placeholderData: (previous, previousQuery) => previousQuery?.queryKey[6] === eventId ? previous : undefined, retry: 1, refetchInterval: 30000});
  const header = <div className="gw-section-heading"><div><h2>My Carrot Audience</h2><p>{admin ? (eventId ? "People introduced or active through this event and their qualifying activity for it." : "Attributed audiences across organizers and their qualifying activity.") : "The people you’ve brought to Carrot and the value they continue to generate."}</p></div>{!admin && data && <Button onClick={() => setInsightsOpen(true)}><BarChart3 size={16} /> View Audience Insights</Button>}</div>;
  if (insightsOpen && data && !admin) return <><Button variant="outline" onClick={() => setInsightsOpen(false)}>Back to My Audience</Button><GrowthAttribution data={data} /></>;
  if (!admin && preferenceQuery.isPending) return <>{header}<p role="status">Loading your audience…</p></>;
  if (!admin && preferenceQuery.isError) return <>{header}<div role="alert" className="gw-error"><p>{preferenceQuery.error.message}</p><Button onClick={() => preferenceQuery.refetch()}>Retry</Button></div></>;
  if (!admin && !preferences) return <>{header}<div role="alert" className="gw-error">Reporting defaults are unavailable. Please check Settings.</div></>;
  if (invalidDates) return <>{header}<div role="alert">The start date must be on or before the end date.</div><label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></>;
  if (query.isPending) return <>{header}<p role="status">Loading your audience…</p></>;
  if (query.isError) return <>{header}<div role="alert" className="gw-error"><p>{query.error.message}</p><Button onClick={() => query.refetch()}>Retry audience</Button></div></>;
  const report = query.data;
  if (admin && (!report.attribution || report.uniqueAudience === undefined || (!eventId && report.unidentifiedSpending === undefined))) return <>{header}<div role="alert" className="gw-error">Audience or attribution data is unavailable.</div></>;
  const currency = selectedCurrency ?? report.currency;
  const rows = report.spending?.filter(row => row.currency === currency) ?? [];
  const amount = (cents: number) => formatMoney(cents / 100, currency, {decimals: 2});
  const total = rows.reduce((sum, row) => sum + row.cents, 0);
  const audienceSize = report.uniqueAudience ?? report.introducedUsers;
  const activePercent = audienceSize ? report.activeAudience / audienceSize * 100 : 0;
  const points = report.rewardAssets.filter(row => row.asset === "points").reduce((sum, row) => sum + row.amount, 0);
  const credits = report.rewardAssets.filter(row => row.asset !== "points").map(row => rewardAmount(row.amount, row.asset)).join(" · ");
  const local = new Intl.DateTimeFormat("en", {timeZone: report.timeZone, year: "numeric", month: "2-digit"}).formatToParts(new Date(report.asOf));
  const year = to ? Number(to.slice(0, 4)) : Number(local.find(p => p.type === "year")!.value);
  const monthIndex = (to ? Number(to.slice(5, 7)) : Number(local.find(p => p.type === "month")!.value)) - 1;
  const trend = Array.from({length: 12}, (_, i) => {
    const month = new Date(Date.UTC(year, monthIndex - 11 + i, 1)).toISOString().slice(0, 7);
    return {month, spend: rows.filter(row => row.month === month).reduce((sum, row) => sum + row.cents, 0)};
  });
  const current = trend[11]!.spend;
  const previous = trend[10]!.spend;
  const breakdown = categories.map(([key, name, Icon, color]) => ({name, color, icon: <Icon size={15} />, value: rows.filter(row => row.category === key).reduce((sum, row) => sum + row.cents, 0)}));
  const largest = total > 0 ? [...breakdown].sort((a, b) => b.value - a.value)[0] : undefined;
  const newChange = report.newLastMonth > 0 ? `${((report.newThisMonth - report.newLastMonth) / report.newLastMonth * 100).toFixed(1)}% vs last month` : report.newThisMonth === 0 ? "0% vs last month" : "No introductions last month to compare";
  const emptyAudience = audienceSize === 0;
  const visible = report.spendDetailVisible || emptyAudience;
  const exportCsv = async () => {
    setExporting(true); setExportError("");
    try {
    const links = [];
    let page = 1;
    let more = true;
    while (more) {
      const pageReport = await apiClient.growthWallet.adminAudience(eventId, page, {from, to, currency});
      if (!pageReport.attribution) throw new Error("Attribution data is unavailable.");
      links.push(...pageReport.attribution.links);
      more = pageReport.attribution.hasMore; page++;
    }
    const csvRows: (string | number)[][] = [["Metric", "Value", "Currency"], ["Event", eventName ?? (eventId || "All Events"), ""], ["Event ID", eventId ?? "All Events", ""], ["Organizer", organizerName ?? (eventId ? "Unavailable" : "All organizers"), ""], ["From", from || "All dates", ""], ["To", to || "All dates", ""], ["Time zone", report.timeZone, ""], ["Users introduced", report.introducedUsers, ""], ["Audience", audienceSize, ""], ["Active users", report.activeAudience, ""], ["New this month", report.newThisMonth, ""], ["New last month", report.newLastMonth, ""], ["Audience spending", visible ? total / 100 : "Private cohort", currency], ...breakdown.map(row => [row.name, visible ? row.value / 100 : "Private cohort", currency]), ...rows.map(row => [`${row.category} ${row.month} activity`, row.count, currency]), ...(admin && !eventId ? [["Unidentified guest spending", report.unidentifiedSpending === null ? "Private cohort" : (report.unidentifiedSpending ?? []).filter(row => row.currency === currency).reduce((sum, row) => sum + row.cents, 0) / 100, currency]] : []), ...report.rewardAssets.map(row => [`Reward ${row.asset}`, row.amount, row.asset]), ...trend.map(row => [`Spend ${row.month}`, visible ? row.spend / 100 : "Private cohort", currency]), ...(report.attribution?.roles ?? []).map(row => [`Attribution ${row.role}`, row.count, ""]), ...links.map(link => [`Link ${link.name}`, link.introduced ?? "Private cohort", "Introductions"]), ...links.map(link => [`Link ${link.name}`, link.touches ?? "Private cohort", "Touches"])];
    const csv = csvRows.map(row => row.map(value => `"${String(value).replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a"); link.href = url; link.download = "carrot-audience.csv"; link.click(); URL.revokeObjectURL(url);
    } catch (error) { setExportError(error instanceof Error ? error.message : "Could not export audience."); } finally { setExporting(false); }
  };
  return <>{header}
    {admin && <div><label>From <input type="date" value={from} onChange={e => {setFrom(e.target.value); setLinkPage(1);}} /></label> <label>To <input type="date" value={to} onChange={e => {setTo(e.target.value); setLinkPage(1);}} /></label> <Button variant="outline" disabled={exporting || query.isFetching} onClick={exportCsv}>{exporting ? "Exporting…" : "Export CSV"}</Button>{exportError && <p role="alert">{exportError}</p>}</div>}
    {query.isPlaceholderData && <p role="status">Updating audience report…</p>}
    {admin && !eventId && <p className="gw-note">All Events counts identified buyers and introduced users once. Guest purchases are reported separately because their buyers cannot be deduplicated. Rewards include all qualifying activity.</p>}
    <div className="gw-audience-stats">
      {admin && <Stat primary label="Combined Audience" value={audienceSize.toLocaleString()} detail="Distinct identified people" icon={Users} />}
      <Stat primary label="Users Introduced" value={report.introducedUsers.toLocaleString()} detail={`+${report.newThisMonth} this month`} icon={Users} />
      <Stat label="Active Users" value={report.activeAudience.toLocaleString()} detail={`${activePercent.toFixed(1)}% · completed paid activity in 30 days`} icon={Activity} />
      <Stat label="New This Month" value={report.newThisMonth.toLocaleString()} detail={newChange} icon={UserPlus} />
      <Stat label="Total Carrot Spend" value={visible ? amount(total) : "Private cohort"} detail={`${currency} · ${admin ? "completed identified-buyer activity" : "completed activity after introduction"}`} icon={Wallet} />
      <Stat label="Rewards Generated" value={rewardAmount(points, "points")} detail={credits || "Net points generated by your audience"} icon={Gift} />
    </div>
    {admin && !eventId && <Panel title="Unidentified guest ticket spending" eyebrow="Separate from identified audience">
      {report.unidentifiedSpending === null ? <p>Guest spending is hidden for small cohorts.</p> : report.unidentifiedSpending?.length === 0 ? <p>No unidentified guest spending.</p> : <><p>Lifetime {currency}: {amount((report.unidentifiedSpending ?? []).filter(row => row.currency === currency).reduce((sum, row) => sum + row.cents, 0))}</p><p className="gw-note">Amounts are net of refunds. Ticket counts do not represent a deduplicated number of people.</p></>}
    </Panel>}
    {admin && report.attribution && <Panel title="Attribution and invitation links" eyebrow="Recorded attribution activity">
      {report.attribution.roles.length === 0 ? <p>No attributed reward activity yet.</p> : report.attribution.roles.map(row => <p key={row.role}>{row.role}: {row.count.toLocaleString()} reward contributions</p>)}
      {report.attribution.links.length === 0 ? <p>No invitation links found.</p> : <div className="gw-table-scroll"><table><thead><tr><th>Link</th><th>Status</th><th>Introductions</th><th>Recorded touches</th></tr></thead><tbody>{report.attribution.links.map(link => <tr key={link.id}><td>{link.name}</td><td>{link.active ? "Active" : "Inactive"}</td><td>{link.introduced === null ? "Private cohort" : link.introduced.toLocaleString()}</td><td>{link.touches === null ? "Private cohort" : link.touches.toLocaleString()}</td></tr>)}</tbody></table></div>}
      <p className="gw-note">Link counts are hidden until the introduced cohort reaches {report.cohortMinimum}; touches are recorded referrals, not anonymous page views.</p>
      <div className="gw-event-pages"><Button variant="outline" disabled={linkPage === 1} onClick={() => setLinkPage(linkPage - 1)}>Previous</Button><span>Page {linkPage}</span><Button variant="outline" disabled={!report.attribution.hasMore} onClick={() => setLinkPage(linkPage + 1)}>Next</Button></div>
    </Panel>}
    {visible ? <>
      <label className="gw-audience-currency">Report currency <select aria-label="Audience report currency" value={currency} onChange={e => setSelectedCurrency(e.target.value as "SZL" | "ZAR")}><option value="SZL">SZL · Emalangeni</option><option value="ZAR">ZAR · Rand</option></select></label>
      <div className="gw-two-col">
        <Panel title="Audience Spending Breakdown" eyebrow="Completed spending, net of refunds"><Breakdown audience data={breakdown} formatValue={amount} centerValue={amount(total)} caption={`${currency} total spend`} />{total === 0 && <p className="gw-subtitle">No completed audience spending in {currency} yet.</p>}</Panel>
        <Panel title="Audience Spend Trend" eyebrow={report.timeZone} action={<select aria-label="Audience chart period" value={months} onChange={e => setMonths(Number(e.target.value))}><option value={3}>Last 3 months</option><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option></select>}><TrendChart audience months={months} data={trend} formatValue={amount} label={`Monthly audience spending in ${currency}`} /></Panel>
      </div>
      <Panel title="Audience Activity" eyebrow={admin ? `${currency} · completed paid activity, net of refunds` : "All currencies · completed paid activity, net of refunds"}><div className="gw-four-stats">{([["ticketing", "Tickets Purchased", Ticket], ["accommodation", "Accommodation Bookings", BedDouble], ["transport", "Transport Bookings", Bus], ["experiences", "Experiences Booked", Sparkles]] as const).map(([category, label, icon]) => <Stat key={category} label={label} value={(admin ? rows : (report.spending ?? [])).filter(row => row.category === category).reduce((sum, row) => sum + row.count, 0).toLocaleString()} detail={admin ? "Within selected dates" : "Since introduction"} icon={icon} />)}</div></Panel>
      <section id="audience-insights"><Panel title="Key Takeaways" eyebrow="From your current audience">{emptyAudience ? <p>Audience insights will appear when people join or complete qualifying activity.</p> : <ul className="gw-checks"><li>{amount(total)} in completed audience spending.</li><li>{report.activeAudience.toLocaleString()} active people ({activePercent.toFixed(1)}%) in the last 30 days.</li>{largest && <li>{largest.name} accounts for the largest share: {(largest.value / total * 100).toFixed(1)}%.</li>}<li>{previous > 0 ? `Spending ${current >= previous ? "grew" : "declined"} by ${Math.abs((current - previous) / previous * 100).toFixed(1)}% compared with last month.` : current > 0 ? `Your audience spent ${amount(current)} this month, with no completed spending last month to compare.` : "No completed spending this month or last month in the selected currency."}</li></ul>}<p className="gw-note">Currencies stay separate. Service activity appears after a verified settlement is recorded. Dates use {report.timeZone}.</p></Panel></section>
    </> : <section id="audience-insights"><Panel title="Audience Insights"><p>Spending details become available when your audience reaches {report.cohortMinimum} introduced users. Individual people and private purchases are never listed here.</p></Panel></section>}
  </>;
}
