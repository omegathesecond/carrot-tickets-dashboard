import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Check,
  Crown,
  Gift,
  Hourglass,
  Info,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useViewerDashboard } from "@/contexts/ViewerDashboardContext";
import { formatMoney } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Panel, Stat } from "./WalletUI";
import { Breakdown, TrendChart } from "./WalletCharts";
import { LiveActivityLedger } from "./LiveActivityLedger";
import { tabs, type WalletTab } from "./navigation";
import {
  GrowthCredits,
  GrowthAttribution,
  GrowthPartnerships,
} from "./GrowthBenefits";
import { GrowthDevAdmin } from "./GrowthDevAdmin";
import { rewardAmount } from "./rewardAmount";
import { categoryIcons } from "./icons";
import type {
  GrowthAsset,
  GrowthOffer,
  GrowthWalletData,
} from "@/types/growthWallet";
import "./growth-wallet.css";

const points = (value: number) => `${value.toLocaleString("en-US")} pts`;
function LiveLevel({ data }: { data: GrowthWalletData }) {
  const tickets = data.level.tickets;
  const current = { name: data.level.current };
  const next = data.level.next ? { name: data.level.next } : null;
  const target = data.level.nextTickets ?? Math.max(10000, tickets);
  const progress = data.level.progress;
  return (
    <>
      <div className="gw-level-hero">
        <div className="gw-medal">
          <Crown size={38} />
        </div>
        <div>
          <p className="gw-eyebrow">
            EARNED FROM QUALIFYING TICKETS
          </p>
          <h2>Carrot {current.name} Organiser</h2>
          <p>
            Current points multiplier: {data.level.multiplierBps / 10000}× the{" "}
            {data.policy.pointsPerTicket}-point base rate.
          </p>
        </div>
      </div>
      <div className="gw-level-progress">
        <div className="gw-row">
          <b>{next ? `Progress to ${next.name}` : "Platinum target reached"}</b>
          <span>{progress.toFixed(1)}%</span>
        </div>
        <div
          className="gw-progress"
          role="progressbar"
          aria-label="Qualifying ticket progress"
          aria-valuenow={Math.min(tickets, target)}
          aria-valuemin={0}
          aria-valuemax={target}
        >
          <div style={{ width: `${progress}%` }} />
        </div>
        <div className="gw-row">
          <b>
            {tickets.toLocaleString()} / {target.toLocaleString()} qualifying
            tickets
          </b>
          <span>
            {next
              ? `${(target - tickets).toLocaleString()} to go`
              : "Target reached"}
          </span>
        </div>
        <p>
          Current level thresholds. Level multipliers apply to new ticket awards;
          payout timing is unchanged.
        </p>
      </div>
    </>
  );
}
export function LiveGrowthWalletRoute() {
  const { user } = useAuth();
  const viewer = useViewerDashboard();
  if (viewer.active || user?.userType !== "vendor")
    return (
      <div role="alert" className="p-6">
        Growth Wallet is available to the organiser owner only.
      </div>
    );
  return (
    <LiveGrowthWallet
      ownerId={user._id}
      ownerName={user.businessName || "Your organiser account"}
      isAdmin={user.isSuperAdmin === true}
    />
  );
}
export function LiveGrowthWallet({
  ownerName,
  ownerId,
  isAdmin = false,
}: {
  ownerName: string;
  ownerId: string;
  isAdmin?: boolean;
}) {
  const cache = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab: WalletTab | "settings" =
    isAdmin && params.get("tab") === "settings"
      ? "settings"
      : tabs.find(([value]) => value === params.get("tab"))?.[0] ?? "earnings";
  const navigate = (value: string) =>
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("tab", value);
      return next;
    });
  const [months, setMonths] = useState(6);
  const [category, setCategory] = useState("All rewards");
  const [review, setReview] = useState<{
    offer: GrowthOffer;
    requestKey: string;
  } | null>(null);
  const [eventId, setEventId] = useState("");
  const [notice, setNotice] = useState("");
  const [rulesOpen, setRulesOpen] = useState(false);
  const dashboard = useQuery({
    queryKey: ["growth-wallet", ownerId, "dashboard"],
    queryFn: () => apiClient.growthWallet.dashboard(),
    refetchInterval: 30000,
    retry: 1,
  });
  const invalidate = () =>
    cache.invalidateQueries({ queryKey: ["growth-wallet"] });
  const sync = useMutation({
    mutationFn: () => apiClient.growthWallet.sync(),
    onSuccess: async (result) => {
      setNotice(
        result.failed
          ? `${result.failed} sale(s) need repair. See the processing details below.`
          : `Reconciled ${result.processed} ticket sale(s).`,
      );
      await invalidate();
    },
  });
  const reserve = useMutation({
    mutationFn: async () => {
      if (!review || !eventId)
        throw new Error(
          "Choose one of your eligible events before confirming.",
        );
      return apiClient.growthWallet.reserve({
        offerId: review.offer.id,
        eventId,
        amount: review.offer.amount,
        asset: review.offer.asset,
        requestKey: review.requestKey,
      });
    },
    onSuccess: async () => {
      setReview(null);
      setNotice(
        review?.offer.delivery === "credit"
          ? "Exchange completed. Restricted credit is now available."
          : "Rewards reserved. Your request is saved and awaiting staff fulfilment.",
      );
      await invalidate();
    },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => apiClient.growthWallet.cancel(id),
    onSuccess: async () => {
      setNotice(
        "Request cancelled. Reserved rewards were returned to your account.",
      );
      await invalidate();
    },
  });
  if (dashboard.isPending || dashboard.isError)
    return (
      <div className="gw">
        <div className="gw-content">
          {isAdmin ? (
            <Tabs value={tab === "settings" ? "settings" : "earnings"} onValueChange={navigate}>
              <div className="gw-tabs-scroll"><TabsList className="gw-tabs">
                <TabsTrigger value="earnings">Earnings</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList></div>
              <TabsContent value="settings" className="gw-tab-content"><GrowthDevAdmin /></TabsContent>
              <TabsContent value="earnings" className="gw-tab-content">
                {dashboard.isPending ? <p role="status">Loading your Growth Wallet…</p> : <div className="gw-error" role="alert"><h2>Could not load Growth Wallet</h2><p>{dashboard.error.message}</p><Button onClick={() => dashboard.refetch()}>Retry Growth Wallet</Button></div>}
              </TabsContent>
            </Tabs>
          ) : dashboard.isPending ? <p role="status">Loading your Growth Wallet…</p> : <div className="gw-error" role="alert"><h2>Could not load Growth Wallet</h2><p>{dashboard.error.message}</p><Button onClick={() => dashboard.refetch()}>Retry Growth Wallet</Button></div>}
        </div>
      </div>
    );
  const data = dashboard.data;
  const clean =
    data.processing.failedSales === 0 && !data.processing.hasMoreToSync;
  const rate = data.policy.pointsPerTicket;
  const tiers = data.level.tiers.map((t) => ({ ...t, threshold: t.tickets }));
  const available = (asset: GrowthAsset) =>
    asset === "points"
      ? data.balance.available
      : data.credits.find((c) => c.asset === asset)!.available;
  const eligibleEvents = (offer: GrowthOffer) =>
    data.events.filter((e) => {
      const asset = offer.creditAsset ?? offer.asset;
      return asset === "points" || asset.split(":")[1] === e.currency;
    });
  const movementError = sync.error || cancel.error;
  const headline = (
    <div className="gw-stats">
      <Stat
        primary
        label="Available Carrot Points"
        value={points(data.balance.available)}
        detail="Cleared points available for rewards"
        icon={Wallet}
      />
      <Stat
        label="Pending points"
        value={points(data.balance.pending)}
        detail={`Clears within ${Math.ceil(data.policy.holdSeconds / 86400)} days`}
        icon={Hourglass}
      />
      <Stat
        label="Net points earned"
        value={points(data.stats.netPoints)}
        detail="Gross awards less refund reversals"
        icon={Gift}
      />
      <Stat
        label="Qualifying paid tickets"
        value={data.stats.qualifyingTickets.toLocaleString()}
        detail="Since the programme started"
        icon={Ticket}
      />
      <Stat
        label="Reserved points"
        value={points(data.balance.reserved)}
        detail="Awaiting staff fulfilment"
        icon={Activity}
      />
    </div>
  );
  // Fill calendar months in the same timezone used by the reporting API.
  const local = new Intl.DateTimeFormat("en", { timeZone: data.reportingTimeZone, year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = Number(local.find(p => p.type === "year")!.value);
  const monthIndex = Number(local.find(p => p.type === "month")!.value) - 1;
  const trend = Array.from({ length: 12 }, (_, i) => {
    const month = new Date(Date.UTC(year, monthIndex - 11 + i, 1)).toISOString().slice(0, 7);
    return { month, rewards: data.months.find((m) => m.month === month)?.points ?? 0 };
  });
  const thisMonth = trend[11].rewards;
  const lastMonth = trend[10].rewards;
  const monthChange = lastMonth === 0
    ? "No earnings last month to compare"
    : `${((thisMonth - lastMonth) / lastMonth * 100).toFixed(1)}% vs last month`;
  const earned = (
    <Panel
      title="Earnings Trend"
      eyebrow={`Net points by original activity month · ${data.reportingTimeZone}`}
      action={
        <select
          aria-label="Earnings chart period"
          value={months}
          onChange={(e) => setMonths(Number(e.target.value))}
        >
          <option value={6}>Last 6 months</option>
          <option value={3}>Last 3 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      }
    >
      {trend.length ? (
        <TrendChart
          months={months}
          data={trend}
          formatValue={points}
          label="Monthly reward points"
        />
      ) : (
        <div className="gw-empty">
          <h3>No qualifying ticket sales yet</h3>
          <p>Sell a paid ticket, then sync your rewards.</p>
        </div>
      )}
    </Panel>
  );
  const contribution = (
    <Panel
      title="Earnings by Source"
      eyebrow="Net point rewards by contribution"
    >
      {data.stats.netPoints > 0 ? (
        <Breakdown
          data={[
            {
              name: "Paid event tickets",
              icon: <Ticket size={15} />,
              detail: "Snapshotted tier rate",
              value:
                data.stats.netPoints -
                data.contributionSources
                  .filter((c) => c.asset === "points")
                  .reduce((sum, c) => sum + c.net, 0),
              color: "#ff7518",
            },
            ...data.contributionSources
              .filter((c) => c.asset === "points")
              .map((c, i) => {
                const labels: Record<string, [string, typeof Gift]> = {
                  acquisition: ["Users introduced", Users], activation: ["Accepted invitations", Users], reactivation: ["Returning users", Users],
                  ticket: ["Introduced users’ ticket purchases", Ticket], accommodation: ["Accommodation bookings", categoryIcons.Accommodation],
                  transport: ["Transport bookings", categoryIcons.Transport], experience: ["Experiences and activities", categoryIcons.Experiences],
                  supplier: ["Supplier referrals", categoryIcons.Suppliers], restaurant: ["Restaurant settlements", categoryIcons.Suppliers],
                  "repeat-event": ["Repeat-event bonuses", categoryIcons.Bonuses], "level-benefit": ["Level bonuses", categoryIcons.Bonuses],
                };
                const entry = labels[c.category];
                const Icon = entry ? entry[1] : Gift;
                return { name: entry ? entry[0] : c.category, icon: <Icon size={15} />, detail: "Verified contribution", value: c.net, color: ["#9c3ceb", "#ef4c91", "#f0c541"][i % 3] };
              }),
          ].filter((c) => c.value > 0)}
          formatValue={points}
          caption="Net point rewards"
        />
      ) : (
        <p className="gw-subtitle">
          Confirmed paid ticket sales created after the pilot starts earn
          points. Accepted invitations and verified service settlements
          contribute additional rewards.
        </p>
      )}
    </Panel>
  );
  const requests = (
    <Panel
      title="Your redemption requests"
      eyebrow={`Latest ${data.redemptions.length} of ${data.redemptionCount} saved requests`}
    >
      <ul className="gw-requests">
        {data.redemptions.map((r) => (
          <li key={r.id}>
            <Gift size={18} />
            <div>
              <b>{r.offerName}</b>
              <small>
                {r.eventName} · {new Date(r.createdAt).toLocaleString()}
              </small>
              <small>
                {r.status === "reserved"
                  ? "Awaiting staff fulfilment"
                  : r.status === "fulfilled"
                    ? "Fulfilment recorded"
                    : "Cancelled"}{" "}
                · {r.id}
              </small>
              {r.completionReference && <small>{r.completionReference}</small>}
            </div>
            <span>{rewardAmount(r.amount, r.asset)}</span>
            {r.status === "reserved" && (
              <Button
                variant="outline"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(r.id)}
              >
                Cancel request
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!data.redemptions.length && (
        <p className="gw-subtitle">
          No requests yet. Reviewing an offer does not spend rewards. Confirmation reserves the displayed asset or completes the reviewed credit exchange.
        </p>
      )}
    </Panel>
  );
  return (
    <div className="gw">
      <div className="gw-content">
        <div className="gw-preview-banner">
          <span>
            <Info size={16} />
            <strong role="status">{data.policy.active ? "Programme active · " : "Programme deactivated · new rewards and spending stopped · "}</strong><b>{data.policy.environment === "dev" ? "DEV PILOT" : "GROWTH WALLET"}</b> Connected to ticket sales and the persistent
            rewards ledger. {data.policy.environment === "dev" ? "Proposed test rates; no production funds." : "Rates set by Carrot administrators. Restricted rewards have no cash-out."}
          </span>
          <button onClick={() => setRulesOpen(true)}>Reward rules</button>
        </div>
        <header className="gw-heading">
          <div>
            <p className="gw-eyebrow">{ownerName}</p>
            <h1>
              Organizer <span>Growth Wallet</span>
            </h1>
            <p>Build value from the paid activity your events create.</p>
          </div>
          <Button
            variant="outline"
            onClick={() => sync.mutate()}
            disabled={sync.isPending}
          >
            <RefreshCw size={15} />
            {sync.isPending ? "Syncing…" : "Sync ticket rewards"}
          </Button>
        </header>
        {notice && (
          <p role="status" className="gw-live-notice">
            {notice}
          </p>
        )}
        {movementError && (
          <p role="alert" className="gw-error">
            {movementError.message}
          </p>
        )}
        {data.policy.paused && (
          <p role="alert" className="gw-error">
            Growth Wallet is deactivated. New rewards and spending are stopped.
          </p>
        )}
        {data.balance.debt > 0 && (
          <div role="alert" className="gw-error">
            <h3>{points(data.balance.debt)} refund shortfall</h3>
            <p>
              Some reversed points were already reserved or redeemed. New
              redemptions are blocked. Cancel unfulfilled requests or ask staff
              to review. Ticket-sale payouts are unaffected.
            </p>
          </div>
        )}
        {data.hasDebt && data.balance.debt === 0 && (
          <p role="alert" className="gw-error">
            A currency-credit refund shortfall blocks reward spending. Check
            Rewards for the affected asset.
          </p>
        )}
        {!clean && (
          <Panel title="Some ticket rewards are still processing">
            <p>
              {data.processing.failedSales} sale(s) need repair.
              {data.processing.hasMoreToSync
                ? " More source changes are waiting for reconciliation."
                : ""}
            </p>
            {data.processing.issues.map((i) => (
              <p key={i.saleId} className="gw-note">
                Sale {i.saleId}: {i.message} · {i.attempts} attempt(s)
              </p>
            ))}
            <p className="gw-note">
              Processing failures are retried and remain visible. Redemptions
              stay blocked until the queue is clear.
            </p>
          </Panel>
        )}
        <Tabs value={tab} onValueChange={navigate}>
          <div className="gw-tabs-scroll">
            <TabsList className="gw-tabs">
              {tabs.map(([value, label]) => (
                <TabsTrigger key={value} value={value}>
                  {label}
                </TabsTrigger>
              ))}
              {isAdmin && <TabsTrigger value="settings">Settings</TabsTrigger>}
            </TabsList>
          </div>
          <TabsContent value="overview" className="gw-tab-content">
            {headline}
            <div className="gw-two-col">
              {contribution}
              {earned}
            </div>
            <div className="gw-two-col">
              <Panel title="Put your points to work">
                <p className="gw-subtitle">
                  Review a reward, choose your event and confirm a request.
                  Points stay reserved until staff confirm fulfilment or you
                  cancel.
                </p>
                <Button className="mt-4" onClick={() => navigate("redeem")}>
                  Explore rewards <ArrowRight size={14} />
                </Button>
              </Panel>
              <Panel
                title="What this pilot earns"
                eyebrow={`Policy ${data.policy.key}`}
              >
                <ul className="gw-checks">
                  <li>
                    <Check />
                    {rate} base points × the snapshotted level multiplier; rounded down per sale.
                  </li>
                  <li>
                    <Check />
                    Free tickets and reseller allocation blocks are excluded.
                  </li>
                  <li>
                    <Check />
                    Refunds and cancelled events reverse the affected points.
                  </li>
                  <li>
                    <ShieldCheck />
                    Ticket proceeds and reward points stay separate.
                  </li>
                </ul>
              </Panel>
            </div>
            <GrowthCredits data={data} />
            <LiveLevel data={data} />
          </TabsContent>
          <TabsContent value="audience" className="gw-tab-content">
            <div className="gw-section-heading">
              <div>
                <h2>Your ticket audience</h2>
                <p>
                  Aggregated qualifying ticket activity since{" "}
                  {new Date(data.policy.ticketStartsAt).toLocaleDateString()}.
                </p>
              </div>
            </div>
            <div className="gw-four-stats">
              <Stat
                primary
                label="Registered buyers activated"
                value={data.stats.registeredCustomers.toLocaleString()}
                detail="Distinct registered buyers; excludes guests"
                icon={Users}
              />
              <Stat
                label="Guest sales"
                value={data.stats.guestSales.toLocaleString()}
                detail="Transactions; not a count of unique people"
                icon={Ticket}
              />
              <Stat
                label="Qualifying sales"
                value={data.stats.qualifyingSales.toLocaleString()}
                detail="Sales with remaining eligible tickets"
                icon={Activity}
              />
              <Stat
                label="Net reward points"
                value={points(data.stats.netPoints)}
                detail="After refund and cancellation reversals"
                icon={Gift}
              />
            </div>
            <Panel title="Ticket spend influenced by your events">
              <div className="gw-mini-stats">
                {data.spendByCurrency.map((s) => (
                  <div key={s.currency}>
                    <strong>
                      {formatMoney(s.cents / 100, s.currency, { decimals: 2 })}
                    </strong>
                    <span>
                      {s.currency} confirmed ticket face value after refunds
                    </span>
                  </div>
                ))}
              </div>
              {!data.spendByCurrency.length && (
                <p className="gw-subtitle">No qualifying ticket spend yet.</p>
              )}
              <p className="gw-note">
                Currencies are reported separately. Individual buyers and
                private purchases are not exposed.
              </p>
            </Panel>
            <GrowthAttribution data={data} />
          </TabsContent>
          <TabsContent value="earnings" className="gw-tab-content">
            <div className="gw-earnings-stats">
              <Stat primary label="This Month" value={points(thisMonth)} detail={monthChange} icon={Activity} />
              <Stat label="Lifetime Rewards" value={points(data.stats.netPoints)} detail="Net points earned" icon={Gift} />
              <Stat label="Pending Rewards" value={points(data.balance.pending)} detail={data.nextClearAt ? `Next clearing ${new Date(data.nextClearAt).toLocaleDateString()}` : `Clears within ${Math.ceil(data.policy.holdSeconds / 86400)} days`} icon={Hourglass} />
              <Stat label="Available Balance" value={points(data.balance.available)} detail="Cleared points ready to redeem" icon={Wallet} />
            </div>
            {data.stats.grossPoints > 0 && <div className="gw-two-col">{contribution}{earned}</div>}
            {data.contributionSources.some((source) => source.asset !== "points" && source.gross > 0) && (
              <Panel title="Other reward credits" eyebrow="Credits are kept separate by currency and purpose">
                <div className="gw-table-scroll"><table><thead><tr><th>Source</th><th>Gross reward</th><th>Net after refunds</th></tr></thead><tbody>
                  {data.contributionSources.filter((source) => source.asset !== "points" && source.gross > 0).map((source) => <tr key={`${source.category}:${source.asset}`}><td>{source.category}</td><td>{rewardAmount(source.gross, source.asset)}</td><td>{rewardAmount(source.net, source.asset)}</td></tr>)}
                </tbody></table></div>
              </Panel>
            )}
            <LiveActivityLedger ownerId={ownerId} />
            <details className="gw-earnings-rules">
              <summary>How earnings work</summary>
              <p>Qualifying activity earns points after verification. Pending rewards clear after the applicable hold. Refunds and cancellations reverse rewards. Redeeming reserves your balance until fulfilment; cancelled requests release it. The journal keeps each movement as a permanent record.</p>
            </details>
          </TabsContent>
          <TabsContent value="rewards" className="gw-tab-content">
            {headline}
            <div className="gw-two-col">
              <Panel title="Your points, reconciled">
                <div className="gw-reconciliation">
                  <p>
                    <span>Gross points awarded</span>
                    <b>{points(data.stats.grossPoints)}</b>
                  </p>
                  <p>
                    <span>Refund / cancellation reversals</span>
                    <b>− {points(data.stats.reversedPoints)}</b>
                  </p>
                  <p>
                    <span>Net earned</span>
                    <b>{points(data.stats.netPoints)}</b>
                  </p>
                  <p>
                    <span>
                      Pending + available − shortfall + reserved + redeemed
                    </span>
                    <b>
                      {points(
                        data.balance.pending +
                          data.balance.available -
                          data.balance.debt +
                          data.balance.reserved +
                          data.balance.redeemed,
                      )}
                    </b>
                  </p>
                </div>
                <p className="gw-note">
                  Each bucket is checked against the journal when this page
                  loads. Redeemed: {points(data.balance.redeemed)}.
                </p>
              </Panel>
              <GrowthCredits data={data} />
            </div>
            {requests}
          </TabsContent>
          <TabsContent value="redeem" className="gw-tab-content">
            <div className="gw-redeem-hero">
              <div>
                <p className="gw-eyebrow">MAKE YOUR NEXT EVENT GO FURTHER</p>
                <h2>Use your Carrot Points.</h2>
                <p>
                  Requests persist . Staff review and confirm fulfilment
                  separately.
                </p>
              </div>
              <div className="gw-hero-points">
                <Gift size={30} />
                <strong>{data.balance.available.toLocaleString()}</strong>
                <span>available Carrot Points</span>
              </div>
            </div>
            <div className="gw-chips" aria-label="Filter reward catalogue">
              {[
                "All rewards",
                ...new Set(data.catalogue.map((o) => o.category)),
              ].map((c) => (
                <button
                  aria-pressed={category === c}
                  key={c}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="gw-offers">
              {data.catalogue
                .filter(
                  (o) => category === "All rewards" || o.category === category,
                )
                .map((o, i) => (
                  <div className="gw-offer" key={o.id}>
                    <div
                      className={`gw-offer-art gw-art-${["spotlight", "purple", "blue", "pink", "green"][i % 5]}`}
                    >
                      <span>CARROT REWARDS · DEV</span>
                      <Gift size={30} />
                      <strong>{o.category.toUpperCase()}</strong>
                    </div>
                    <div className="gw-offer-body">
                      <h3>{o.name}</h3>
                      <p>{o.description}</p>
                      <strong className="gw-offer-price">
                        {rewardAmount(o.amount, o.asset)}
                      </strong>
                      <Button
                        disabled={
                          available(o.asset) < o.amount ||
                          !clean || !data.policy.active ||
                          data.hasDebt ||
                          data.policy.paused ||
                          !eligibleEvents(o).length
                        }
                        onClick={() => {
                          reserve.reset();
                          setReview({
                            offer: o,
                            requestKey: crypto.randomUUID(),
                          });
                          setEventId("");
                        }}
                      >
                        Review reward <ArrowRight size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
            {!data.events.length && (
              <p role="status">
                Publish one of your own events  before requesting an event
                reward.
              </p>
            )}
            {requests}
          </TabsContent>
          <TabsContent value="levels" className="gw-tab-content">
            <LiveLevel data={data} />
            <div className="gw-levels">
              {tiers.map((t) => (
                <div
                  key={t.name}
                  className={
                    data.stats.qualifyingTickets >= t.threshold
                      ? "gw-current-level"
                      : ""
                  }
                >
                  <Crown />
                  <h3>{t.name}</h3>
                  <b>{t.threshold.toLocaleString()} qualifying tickets</b>
                  <span>{t.multiplierBps / 10000}× points</span>
                </div>
              ))}
            </div>
            <GrowthPartnerships data={data} />
          </TabsContent>
          <TabsContent value="activity" className="gw-tab-content">
            {headline}
            <LiveActivityLedger ownerId={ownerId} />
          </TabsContent>
          {isAdmin && <TabsContent value="settings" className="gw-tab-content"><GrowthDevAdmin /></TabsContent>}
        </Tabs>
        <footer className="gw-footer">
          <span>
            <ShieldCheck size={14} />
            Reward points are separate from ticket-sale payouts.
          </span>
          <span>
            Last processed:{" "}
            {data.stats.lastProcessedAt
              ? new Date(data.stats.lastProcessedAt).toLocaleString()
              : "No sales processed yet"}
          </span>
        </footer>
        <Dialog open={rulesOpen} onOpenChange={setRulesOpen}>
          <DialogContent className="gw-dialog">
            <DialogHeader>
              <DialogTitle>Ticket reward rules</DialogTitle>
              <DialogDescription>
                Rates are set by Carrot administrators. Each earning keeps the rules that applied when it was created.
              </DialogDescription>
            </DialogHeader>
            <ul className="gw-checks">
              <li>
                <Check />
                {rate} base points × the snapshotted multiplier, rounded down per sale, from sales created after{" "}
                {new Date(data.policy.ticketStartsAt).toLocaleString()}.
              </li>
              <li>
                <Check />
                Paid tickets must be issued; pending/failed payments do not
                earn.
              </li>
              <li>
                <Check />
                Points clear after a {data.policy.holdSeconds}-second clearing
                hold.
              </li>
              <li>
                <Check />
                Free tickets and reseller allocations are excluded.
              </li>
              <li>
                <Check />
                Refunds/cancelled events append reversals, including partial
                refunds.
              </li>
              <li>
                <Check />
                Requests reserve points; cancellation releases them. Staff
                confirm fulfilment.
              </li>
            </ul>
            <p>
              Shared credits use {data.policy.terms.poolBps / 100}% of retained margin, capped at {data.policy.terms.poolCapCents / 100}
              currency units per transaction. Shares: {data.policy.terms.originatorBps / 100}% originator, {data.policy.terms.eventBps / 100}% event, {data.policy.terms.referrerBps / 100}% referrer. Originator term: {data.policy.terms.originDays} days; referral window: {data.policy.terms.referralDays} days. Points,
              service credits and currencies stay separate. No expiry applies in
              this proposed policy. Refund shortfalls block spending; event
              payouts are never debited.
            </p>
          </DialogContent>
        </Dialog>
        <Dialog
          open={!!review}
          onOpenChange={(open) => {
            if (!open && !reserve.isPending) setReview(null);
          }}
        >
          <DialogContent className="gw-dialog">
            <DialogHeader>
              <DialogTitle>Review reward request</DialogTitle>
              <DialogDescription>
                Point-to-credit exchanges complete atomically . Service
                requests reserve the displayed asset for staff review; no
                external booking, message or payment is dispatched.
              </DialogDescription>
            </DialogHeader>
            {review && (
              <>
                <div className="gw-review">
                  <h3>{review.offer.name}</h3>
                  <p>{review.offer.description}</p>
                  <div>
                    <span>Reward cost</span>
                    <b>
                      {rewardAmount(review.offer.amount, review.offer.asset)}
                    </b>
                  </div>
                  <div>
                    <span>Available after reservation</span>
                    <b>
                      {rewardAmount(
                        available(review.offer.asset) - review.offer.amount,
                        review.offer.asset,
                      )}
                    </b>
                  </div>
                </div>
                <label className="gw-event-picker">
                  Choose your event
                  <select
                    aria-label="Reward event"
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                  >
                    <option value="">Select an eligible event</option>
                    {eligibleEvents(review.offer).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
                {reserve.isError && <p role="alert">{reserve.error.message}</p>}
                <Button
                  disabled={
                    reserve.isPending ||
                    !eventId ||
                    available(review.offer.asset) < review.offer.amount ||
                    !clean || !data.policy.active ||
                    data.hasDebt ||
                    data.policy.paused
                  }
                  onClick={() => reserve.mutate()}
                >
                  {reserve.isPending ? "Reserving…" : "Confirm reward request"}
                  <ArrowRight size={14} />
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
